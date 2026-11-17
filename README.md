# 🚀 Data FilterFlow

## 📊 Overview

**Data FilterFlow** is a modern web-based platform designed to **upload, analyze, clean, transform, visualize, and export datasets efficiently**.

The platform provides an interactive workflow that allows users to **import datasets, detect data issues, apply cleaning operations, visualize patterns, and export the final processed data**.

It is built for **data analysts, researchers, developers, and data engineers** who need an easy way to prepare datasets for analysis or machine learning pipelines.

---

# ✨ Core Features

## 📂 Dataset Upload & Import

Users can easily upload datasets directly from their system.

Supported formats:

* CSV
* Excel
* JSON
* TSV

### Import Controls

The upload system allows users to:

* Drag & Drop datasets
* Browse files manually
* Select specific **columns**
* Select specific **rows**
* Import selected data only

### Dataset Metadata

When a dataset is uploaded, the system records:

* Dataset name
* Upload timestamp
* Number of rows
* Number of columns

This information is displayed in the **Overview dashboard**.

---

# 📊 Dataset Overview Dashboard

The **Overview page** provides a quick summary of the dataset.

Metrics displayed include:

* Total Rows
* Total Columns
* Missing Values
* Duplicate Rows
* Outliers
* Dataset Quality Score

### Dataset Health Monitor

The system automatically detects issues such as:

* Missing values
* Data inconsistencies
* Outliers
* incomplete fields

Issues are categorized by severity:

* 🔴 High
* 🟡 Medium
* 🟢 Low

---

# 🔍 Data Profiling

The **Data Profiling panel** analyzes each column in the dataset.

It provides:

* Unique value count
* Missing value percentage
* Column data type
* Column completeness score

This helps users understand **data distribution and quality before cleaning**.

---

# 🧹 Data Cleaning Tools

The platform includes powerful **dataset cleaning tools**:

### Missing Values

Handle missing values by:

* Removing rows
* Filling values
* Applying default replacements

### Duplicate Removal

Detect and remove duplicate rows.

### Text Cleaning

Clean text data by:

* trimming spaces
* formatting text
* removing invalid characters

### Outlier Detection

Automatically detect unusual values in numeric columns.

### Column Operations

* rename columns
* remove columns
* change data types

---

# ⚙️ Data Processing Pipeline

The **Pipeline feature** allows users to build a **data cleaning workflow**.

Users can:

* Add multiple cleaning steps
* Track transformation history
* Apply processing sequentially

This creates a structured **data transformation pipeline**.

---

# 📈 Data Visualization (Feature Coming Soon)

Data FilterFlow includes built-in **data visualization tools** to help users understand patterns in datasets.

Supported charts include:

* Bar Charts
* Line Charts
* Pie Charts
* Histograms


# 📤 Export Processed Data

After cleaning and transformation, users can export datasets in multiple formats:

* CSV
* Excel
* JSON
* Python-ready format

This allows easy integration with:

* Data analysis tools
* Python workflows


---

# 🕘 Dataset Version History

The system maintains a **version history of datasets**.

Users can:

* View raw dataset versions
* Track transformation history
* Revert to earlier dataset states

---

# 🛠️ Tech Stack

### Frontend

* React
* TypeScript
* Vite
* Tailwind CSS
* ShadCN UI

### Backend

* Supabase
* Authentication
* Database

### Development Tools

* ESLint
* PostCSS
* Vitest

---

# 📂 Project Structure

```
data-filterflow/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── FileUpload
│   │   ├── DataTable
│   │   ├── ProfilingPanel
│   │   ├── CleaningTools
│   │   ├── PipelinePanel
│   │   ├── VisualizationPanel
│   │   └── ExportPanel
│   │
│   ├── pages/
│   │   ├── Overview
│   │   ├── DataProfiling
│   │   ├── Cleaning
│   │   ├── Pipeline
│   │   ├── Export
│   │   └── Versions
│   │
│   ├── contexts/
│   │
│   ├── hooks/
│   │
│   ├── lib/
│   │
│   └── integrations/
│       └── supabase
│
├── supabase/
│   ├── functions
│   └── migrations
│
└── package.json
```

---

# ⚙️ Installation & Setup

## 1️⃣ Clone the Repository

```
git clone https://github.com/yourusername/data-filterflow.git
cd data-filterflow
```

---

## 2️⃣ Install Dependencies

```
npm install
```

---

## 3️⃣ Configure Environment Variables

Create `.env`

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

---

## 4️⃣ Run Development Server

```
npm run dev
```

Application runs at:

```
http://localhost:5173
```

---

# 📊 Application Workflow

1️⃣ Upload dataset
2️⃣ Select rows & columns to import
3️⃣ View dataset overview
4️⃣ Profile data columns
5️⃣ Apply cleaning tools
6️⃣ Build transformation pipeline
7️⃣ Visualize data patterns
8️⃣ Export processed dataset

---

# 🔮 Future Improvements

* AI-powered data cleaning
* Automatic data quality scoring
* Advanced visual dashboards
* Machine learning preprocessing tools
* Collaborative dataset editing
* Cloud dataset storage

---

# 👨‍💻 Author

**Dhrubojyoti Mondal**

Computer Science & Engineering Student

Areas of Interest:

* Data Engineering
* SQL Development
* AI Automation
* Data Visualization
* Web Technologies

---

# ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub.


