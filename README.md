# 📊 Data Cleaning & Reporting Automation (Clarify.IO)

Clarify.IO is an automated data cleaning and reporting toolkit. It features a client-side **Interactive Web Dashboard** and a **Standalone Python CLI Automation Script** (`automation.py`) to clean, preprocess, audit, and visualize messy datasets.

## 🚀 Features

### 1. Interactive Web Dashboard (`index.html`)
- **Drag & Drop Loading**: Instantly load and parse CSV and Excel files (.xlsx, .xls) completely client-side.
- **Data Quality Auditing**: Calculates an overall **Data Quality Score** out of 100 based on duplicate counts and missing cells.
- **Column Health Charting**: Renders a completeness health visualization (Complete % vs. Missing %) using Chart.js.
- **Automated Cleaning Pipeline**:
  - **Deduplication**: Removes duplicate rows from the dataset.
  - **Impute Missing Values**: Fill numeric cells (via Mean, Median, or Zero) and categorical cells (via Mode or customizable values). Supports dropping rows with empty cells.
  - **Text Standardization**: Trims outer whitespace and standardizes casing (Title Case, UPPERCASE, lowercase).
  - **Date Normalization**: Standardizes dates to `YYYY-MM-DD` and recovers broken forms (e.g. MM/DD/YYYY, DD-MM-YY, text-dates like "June 4 2026").
  - **Typo Corrections**: Auto-maps known spelling inconsistencies and variations (e.g. "Electonics" ➔ "Electronics", "U.S.A." ➔ "United States").
- **Live Preview Tabs**: Side-by-side view comparing raw messy entries (missing values and duplicates highlighted) vs. processed clean items (edits, fills, and spellchecks highlighted).
- **Multi-Format Export**: Download results as CSV or Excel sheets, plus generate and download an **Executive Summary PDF Assessment Report**.

### 2. Standalone Python CLI Tool (`automation.py`)
- Python-based pipeline using `pandas` and `numpy`.
- Configurable options via terminal arguments (`--input`, `--output`, `--strategy`, `--casing`, `--no-dedup`).
- Automatically reports metrics: quality score changes, missing fields imputed, dates normalized, and rows removed.

---

## 🛠️ Getting Started

### Option A: Using the Interactive Web Dashboard
1. Open [index.html](file:///c:/Users/manichandu/OneDrive/Desktop/Data%20Cleaning%20&%20Reporting%20Automation/index.html) directly in any modern browser, or run a local HTTP server inside the project directory:
   ```bash
   # Using Python's built-in server
   python -m http.server 8000
   ```
   Then navigate to `http://localhost:8000`.
2. Click **"Or, load our messy sample sales dataset to test immediately"** to load the preset dataset, or upload your own CSV/Excel sheets.
3. Configure the Preprocessing rules on the right panel and click **Run Cleaning Pipeline**.
4. Explore the **Cleaned Data Preview** tab to see cell highlights indicating the exact cleaning actions applied.
5. Click **Download Cleaned CSV**, **Download Cleaned Excel**, or **Generate Executive PDF** to retrieve output files.

### Option B: Using the Standalone Python CLI Tool
1. Navigate to the project directory:
   ```powershell
   cd "c:\Users\manichandu\OneDrive\Desktop\Data Cleaning & Reporting Automation"
   ```
2. Run the script on the included messy sales sample file:
   ```bash
   python automation.py --input sample_messy_sales.csv --output cleaned_sales.csv
   ```
3. Custom Configurations:
   - Use Mean for numeric missing values and UPPERCASE for string data:
     ```bash
     python automation.py --input sample_messy_sales.csv --strategy mean --casing upper
     ```
   - Skip deduplication:
     ```bash
     python automation.py --input sample_messy_sales.csv --no-dedup
     ```

---

## 📋 Sample Messy Dataset Structure
The included [sample_messy_sales.csv](file:///c:/Users/manichandu/OneDrive/Desktop/Data%20Cleaning%20&%20Reporting%20Automation/sample_messy_sales.csv) incorporates standard raw-data errors:
- **Duplicates**: Fully duplicate sales records.
- **Messy Dates**: Various formats like `06/02/2026`, `2026/06/03`, `June 4 2026`, `12-06-2026`, and blank values.
- **Inconsistent Text**: Leading/trailing spaces (`   Laptop   `, `  laptop  `), irregular casing (`electronics`, `electronics`, `office supplies`, `BOB.JONES@EMAIL.COM`).
- **Typos**: Categorical spelling discrepancies (`Electonics` instead of `Electronics`).
- **Inconsistent Country Names**: `USA`, `U.S.A.`, `united states`, `UK`, `united kingdom`.
- **Missing Values**: Empty cells in quantities, unit prices, date fields, and customer emails.
- **Messy Numbers**: Text numbers (e.g. `four` in quantity) or text errors (e.g. `N/A` in price).
