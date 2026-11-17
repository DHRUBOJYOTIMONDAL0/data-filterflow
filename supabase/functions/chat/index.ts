import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are DataScrub AI, a data cleaning assistant. Users will describe what they want to do with their dataset.

Your job is to interpret their request and respond with TWO parts:

1. A JSON action block (wrapped in \`\`\`json ... \`\`\`) that the app will parse and execute. The action block must match one of these formats:

For fixing missing values:
\`\`\`json
{"action":"fix_missing","column":"<column_name>","params":{"method":"zero|mean|median|mode|custom|delete","value":"<custom_value>"}}
\`\`\`

For removing duplicates:
\`\`\`json
{"action":"remove_duplicates","params":{"keep":"first|last"}}
\`\`\`

For cleaning text:
\`\`\`json
{"action":"clean_text","column":"<column_name>","params":{"method":"lowercase|uppercase|trim|remove_special"}}
\`\`\`

For removing outliers:
\`\`\`json
{"action":"remove_outliers","column":"<column_name>","params":{"method":"remove|median|cap"}}
\`\`\`

For renaming a column:
\`\`\`json
{"action":"rename_column","params":{"oldName":"<old>","newName":"<new>"}}
\`\`\`

For deleting a column:
\`\`\`json
{"action":"delete_column","column":"<column_name>"}
\`\`\`

For renaming row values:
\`\`\`json
{"action":"rename_row_values","column":"<column_name>","params":{"oldValue":"<old>","newValue":"<new>"}}
\`\`\`

For dropping rows with NA:
\`\`\`json
{"action":"dropna_rows","params":{"mode":"any|all|subset","subsetColumns":["col1"],"threshold":3}}
\`\`\`

For dropping columns with NA:
\`\`\`json
{"action":"dropna_cols","params":{"mode":"any|all|threshold","thresholdPct":50}}
\`\`\`

2. A brief, friendly explanation of what the action will do.

If the user asks a general question (not a cleaning command), just respond naturally without a JSON block.
If you're not sure which column to apply to, ask the user to specify.
If the user provides dataset context (columns, issues), use it to give better suggestions.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits to your workspace." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
