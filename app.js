// Data Cleaning & Reporting Automation JavaScript Logic

// Global state variables
let rawData = [];
let cleanedData = [];
let columns = [];
let dataQualityMetrics = {};
let fileInfo = { name: '', size: 0, type: '' };
let columnHealthChart = null;

// DOM Elements
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const sampleBtn = document.getElementById('sample-btn');
const dashboardView = document.getElementById('dashboard-view');
const uploadView = document.getElementById('upload-view');

const fileNameEl = document.getElementById('file-name');
const fileSizeEl = document.getElementById('file-size');

// Metric Elements
const metricTotalRows = document.getElementById('metric-total-rows');
const metricTotalCols = document.getElementById('metric-total-cols');
const metricTotalDups = document.getElementById('metric-total-dups');
const metricTotalMissing = document.getElementById('metric-total-missing');
const qualityGaugeText = document.getElementById('quality-gauge-text');
const qualityGaugeCircle = document.getElementById('quality-gauge-circle');

// Rule Inputs
const dedupSwitch = document.getElementById('rule-dedup');
const missingStrategy = document.getElementById('rule-missing-strategy');
const casingStrategy = document.getElementById('rule-casing');
const dateNormSwitch = document.getElementById('rule-date-norm');
const spellingSwitch = document.getElementById('rule-spelling');

// Action Buttons
const cleanBtn = document.getElementById('btn-clean');
const downloadCsvBtn = document.getElementById('btn-download-csv');
const downloadExcelBtn = document.getElementById('btn-download-excel');
const downloadPdfBtn = document.getElementById('btn-download-pdf');
const resetBtn = document.getElementById('btn-reset');

// Tables and Tabs
const rawTabBtn = document.getElementById('tab-raw-btn');
const cleanTabBtn = document.getElementById('tab-clean-btn');
const tableTitle = document.getElementById('table-view-title');
const tableHeader = document.getElementById('table-header');
const tableBody = document.getElementById('table-body');
const logsBox = document.getElementById('logs-box');

// Setup upload listeners
uploadZone.addEventListener('click', () => fileInput.click());
uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('dragover');
});
uploadZone.addEventListener('dragleave', () => {
  uploadZone.classList.remove('dragover');
});
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('dragover');
  if (e.dataTransfer.files.length > 0) {
    handleFile(e.dataTransfer.files[0]);
  }
});
fileInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    handleFile(e.target.files[0]);
  }
});

// Load sample data trigger
sampleBtn.addEventListener('click', loadSampleData);

// Reset handler
resetBtn.addEventListener('click', () => {
  rawData = [];
  cleanedData = [];
  columns = [];
  dataQualityMetrics = {};
  fileInfo = { name: '', size: 0, type: '' };
  
  // Reset DOM
  fileInput.value = '';
  dashboardView.classList.add('hidden');
  uploadView.classList.remove('hidden');
  logsBox.innerHTML = '';
});

// Load sample messy sales CSV
function loadSampleData() {
  addLog("Loading sample messy dataset...", "info");
  fetch('sample_messy_sales.csv')
    .then(response => {
      if (!response.ok) {
        throw new Error("Could not find sample_messy_sales.csv");
      }
      return response.text();
    })
    .then(csvText => {
      fileInfo = { name: 'sample_messy_sales.csv', size: csvText.length, type: 'text/csv' };
      parseCsvData(csvText);
    })
    .catch(error => {
      addLog(`Failed to fetch sample file: ${error.message}. Generating inline sample dataset...`, "warn");
      // Fallback: Generate static data in case the fetch fails (e.g. running in simple file scheme)
      const inlineCsv = `Transaction_ID,Date,Product_Name,Category,Quantity,Unit_Price,Customer_Email,Country
TX-1001,2026-06-01,   Laptop   ,Electronics,2,1200.00,john.doe@example.com,USA
TX-1002,06/02/2026,Wireless Mouse,electronics,5,25.50,jane.smith@example.com,United States
TX-1003,2026/06/03,Office Chair,Office Supplies,1,150.00,BOB.JONES@EMAIL.COM,united states
TX-1004,June 4 2026,Laptop,Electonics,1,1200.00,john.doe@example.com,U.S.A.
TX-1002,06/02/2026,Wireless Mouse,electronics,5,25.50,jane.smith@example.com,United States
TX-1005,,Desk Organizer,Office Supplies,,15.00,sara.w@example.com,UK
TX-1006,2026-06-06,Bluetooth Speaker,Electronics,3,N/A,mike.d@example.com,united kingdom
TX-1007,07/06/2026,Wireless Mouse,Electronics,2,25.50,jane.smith@example.com,USA
TX-1008,2026-06-08,  laptop  ,electronics,1,1200.00,david.k@example.com,United Kingdom
TX-1009,2026-06-09,Keyboard,Electronics,four,45.00,emily.t@example.com,USA
TX-1010,2026-06-10,USB-C Cable,electronics,10,12.99,lisa.m@example.com,U.S.A.
TX-1011,2026-06-11,Office Chair,office supplies,2,150.00,alice.w@example.com,UK
TX-1012,12-06-2026,Monitor,Electronics,1,300.00,,Canada
TX-1013,2026-06-13,Laptop,Electronics,1,1200.00,john.doe@example.com,USA
TX-1013,2026-06-13,Laptop,Electronics,1,1200.00,john.doe@example.com,USA
TX-1014,2026-06-14,Desk Organizer,Office Supplies,2,15.00,sara.w@example.com,United Kingdom
TX-1015,2026-06-15,USB-C Hub,electronics,-1,49.99,peter.h@example.com,USA
TX-1016,16/06/2026,Wireless Mouse,Electronics,2,25.50,jane.smith@example.com,United States
TX-1017,2026-06-17,Keyboard,Electronics,3,45.00,emily.t@example.com,USA
TX-1018,2026-06-18,Office Chair,Office Supplies,,150.00,bob.jones@email.com,United States`;
      fileInfo = { name: 'sample_messy_sales.csv', size: inlineCsv.length, type: 'text/csv' };
      parseCsvData(inlineCsv);
    });
}

// File handlers
function handleFile(file) {
  fileInfo = {
    name: file.name,
    size: file.size,
    type: file.type || (file.name.endsWith('.csv') ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  };
  
  addLog(`Uploading file: ${fileInfo.name} (${formatBytes(fileInfo.size)})`, "info");
  
  const reader = new FileReader();
  
  if (fileInfo.name.endsWith('.csv')) {
    reader.onload = function(e) {
      parseCsvData(e.target.result);
    };
    reader.readAsText(file);
  } else if (fileInfo.name.endsWith('.xlsx') || fileInfo.name.endsWith('.xls')) {
    reader.onload = function(e) {
      const data = new Uint8Array(e.target.result);
      parseExcelData(data);
    };
    reader.readAsArrayBuffer(file);
  } else {
    alert("Unsupported file format! Please upload a CSV or Excel file.");
    addLog("Upload rejected: Unsupported file format", "err");
  }
}

// Format byte size
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Parse CSV Text
function parseCsvData(csvText) {
  Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    complete: function(results) {
      if (results.errors.length > 0) {
        addLog(`Parsed CSV with ${results.errors.length} warnings.`, "warn");
      }
      rawData = results.data;
      columns = results.meta.fields || [];
      initializeDashboard();
    },
    error: function(err) {
      addLog(`Failed parsing CSV: ${err.message}`, "err");
      alert("Error parsing CSV data.");
    }
  });
}

// Parse Excel Data using SheetJS
function parseExcelData(arrayBufferData) {
  try {
    const workbook = XLSX.read(arrayBufferData, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    // Convert to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
    if (jsonData.length === 0) {
      addLog("Excel sheet is empty!", "err");
      alert("Selected Excel worksheet contains no data.");
      return;
    }
    
    rawData = jsonData;
    columns = Object.keys(jsonData[0]);
    initializeDashboard();
  } catch (error) {
    addLog(`Failed parsing Excel: ${error.message}`, "err");
    alert("Error parsing Excel workbook.");
  }
}

// Prepare UI and analyze initial dataset
function initializeDashboard() {
  addLog(`Successfully loaded ${rawData.length} rows and ${columns.length} columns.`, "info");
  
  // Set UI Details
  fileNameEl.textContent = fileInfo.name;
  fileSizeEl.textContent = formatBytes(fileInfo.size);
  
  // Perform Initial Health Analysis
  analyzeDataHealth(rawData, true);
  
  // Populate UI metric details
  updateMetricsDisplay(dataQualityMetrics);
  
  // Default cleaned data same as raw at beginning
  cleanedData = JSON.parse(JSON.stringify(rawData));
  
  // Draw preview table
  renderTable(rawData, 'raw');
  
  // Switch Views
  uploadView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  
  // Activate raw tab button
  setActiveTab('raw');
  
  // Trigger initial Column Health chart
  drawColumnHealthChart();
  
  addLog("Dashboard initialized. Ready for cleaning execution.", "info");
}

// Basic health analytics
function analyzeDataHealth(data, initial = true) {
  const rowCount = data.length;
  const colCount = columns.length;
  
  // Detect duplicates
  const seenRows = new Set();
  let duplicateCount = 0;
  
  // Check missing cells per column
  const missingCounts = {};
  columns.forEach(col => missingCounts[col] = 0);
  
  data.forEach(row => {
    // Duplicate detection check
    const rowStr = JSON.stringify(row);
    if (seenRows.has(rowStr)) {
      duplicateCount++;
    } else {
      seenRows.add(rowStr);
    }
    
    // Missing cells check
    columns.forEach(col => {
      const val = row[col];
      if (val === undefined || val === null || String(val).trim() === '' || String(val).toLowerCase() === 'n/a') {
        missingCounts[col]++;
      }
    });
  });
  
  const totalCells = rowCount * colCount;
  const totalMissing = Object.values(missingCounts).reduce((a, b) => a + b, 0);
  
  // Score formula:
  // Base 100
  // Penalty for duplicate rows (up to 50pts)
  // Penalty for missing cells (up to 50pts)
  const missingPenalty = totalCells > 0 ? (totalMissing / totalCells) * 50 : 0;
  const duplicatePenalty = rowCount > 0 ? (duplicateCount / rowCount) * 50 : 0;
  const qualityScore = Math.max(0, Math.min(100, Math.round(100 - (missingPenalty + duplicatePenalty))));
  
  dataQualityMetrics = {
    rowCount,
    colCount,
    duplicateCount,
    totalMissing,
    missingCounts,
    qualityScore
  };
}

// Update UI Numbers
function updateMetricsDisplay(metrics) {
  metricTotalRows.textContent = metrics.rowCount;
  metricTotalCols.textContent = metrics.colCount;
  metricTotalDups.textContent = metrics.duplicateCount;
  metricTotalMissing.textContent = metrics.totalMissing;
  
  // Quality Score Gauge
  qualityGaugeText.textContent = `${metrics.qualityScore}%`;
  
  // Update Ring animation offset
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  qualityGaugeCircle.style.strokeDasharray = `${circumference} ${circumference}`;
  
  const offset = circumference - (metrics.qualityScore / 100) * circumference;
  qualityGaugeCircle.style.strokeDashoffset = offset;
  
  // Update gauge color based on score
  if (metrics.qualityScore < 50) {
    qualityGaugeCircle.setAttribute('stroke', '#ef4444'); // Red
  } else if (metrics.qualityScore < 80) {
    qualityGaugeCircle.setAttribute('stroke', '#f59e0b'); // Amber
  } else {
    qualityGaugeCircle.setAttribute('stroke', '#10b981'); // Green
  }
}

// Render Table preview in UI
function renderTable(data, mode = 'raw') {
  // Clear table headers and rows
  tableHeader.innerHTML = '';
  tableBody.innerHTML = '';
  
  tableTitle.textContent = mode === 'raw' ? 'Messy Input Data Preview' : 'Cleaned Output Data Preview';
  
  if (data.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.setAttribute('colspan', columns.length || 1);
    td.textContent = "No data available.";
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }
  
  // Headers
  columns.forEach(col => {
    const th = document.createElement('th');
    th.textContent = col;
    tableHeader.appendChild(th);
  });
  
  // Display only first 50 rows for performance
  const displayLimit = Math.min(data.length, 50);
  
  for (let i = 0; i < displayLimit; i++) {
    const row = data[i];
    const tr = document.createElement('tr');
    
    // Check if this row was a duplicate that was removed (only relevant for comparing logs)
    let isRowDuplicate = false;
    if (mode === 'raw') {
      // Check if duplicate in raw
      const matches = rawData.filter(r => JSON.stringify(r) === JSON.stringify(row));
      if (matches.length > 1 && rawData.indexOf(row) !== rawData.indexOf(matches[0])) {
        isRowDuplicate = true;
      }
    }
    
    columns.forEach(col => {
      const td = document.createElement('td');
      const val = row[col];
      td.textContent = val !== undefined && val !== null ? val : '';
      
      // Highlights for raw mode (visualize errors)
      if (mode === 'raw') {
        if (val === undefined || val === null || String(val).trim() === '' || String(val).toLowerCase() === 'n/a') {
          td.innerHTML = `<span class="badge badge-missing">Missing</span>`;
          td.classList.add('cell-highlight-removed');
        } else if (isRowDuplicate) {
          td.classList.add('cell-highlight-removed');
          td.setAttribute('title', 'Duplicate Row');
        }
      }
      // Highlights for clean mode (visualize edits)
      else if (mode === 'clean') {
        const rawRow = rawData[i]; // Compare index-to-index (caution: deduplication shifts rows)
        // Find if val was imputed or standardized
        const rawVal = findRawValueForCleanedRow(row, col);
        
        if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '' || String(rawVal).toLowerCase() === 'n/a') {
          td.classList.add('cell-highlight-filled');
          td.setAttribute('title', `Imputed missing cell`);
        } else if (String(val) !== String(rawVal)) {
          td.classList.add('cell-highlight-corrected');
          td.setAttribute('title', `Corrected spelling or casing. Original: "${rawVal}"`);
        }
      }
      
      tr.appendChild(td);
    });
    tableBody.appendChild(tr);
  }
}

// Find original raw value for highlight comparison
function findRawValueForCleanedRow(cleanedRow, col) {
  // Since deduplication changes row offsets, match based on key columns: Transaction_ID or customer emails
  const idCol = columns.find(c => c.toLowerCase().includes('id') || c.toLowerCase().includes('transaction'));
  if (idCol && cleanedRow[idCol]) {
    const rawMatch = rawData.find(r => r[idCol] === cleanedRow[idCol]);
    return rawMatch ? rawMatch[col] : null;
  }
  return null;
}

// Toggle Tabs
rawTabBtn.addEventListener('click', () => {
  setActiveTab('raw');
  renderTable(rawData, 'raw');
});

cleanTabBtn.addEventListener('click', () => {
  setActiveTab('clean');
  renderTable(cleanedData, 'clean');
});

function setActiveTab(tab) {
  if (tab === 'raw') {
    rawTabBtn.classList.add('active');
    cleanTabBtn.classList.remove('active');
  } else {
    rawTabBtn.classList.remove('active');
    cleanTabBtn.classList.add('active');
  }
}

// Chart.js render column health
function drawColumnHealthChart() {
  const ctx = document.getElementById('column-health-chart').getContext('2d');
  
  if (columnHealthChart) {
    columnHealthChart.destroy();
  }
  
  const labels = columns;
  const missingData = [];
  const validData = [];
  const rowCount = rawData.length;
  
  columns.forEach(col => {
    const missing = dataQualityMetrics.missingCounts[col] || 0;
    const missingPct = rowCount > 0 ? (missing / rowCount) * 100 : 0;
    missingData.push(Math.round(missingPct));
    validData.push(Math.round(100 - missingPct));
  });
  
  columnHealthChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Complete %',
          data: validData,
          backgroundColor: 'rgba(124, 58, 237, 0.75)',
          borderColor: '#8b5cf6',
          borderWidth: 1
        },
        {
          label: 'Missing/Invalid %',
          data: missingData,
          backgroundColor: 'rgba(239, 68, 68, 0.75)',
          borderColor: '#ef4444',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          stacked: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#a1a1aa', font: { family: 'Outfit' } }
        },
        y: {
          stacked: true,
          max: 100,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { 
            color: '#a1a1aa', 
            font: { family: 'Outfit' },
            callback: function(value) { return value + "%" }
          }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { color: '#f3f4f6', font: { family: 'Outfit', size: 11 } }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return `${context.dataset.label}: ${context.raw}%`;
            }
          }
        }
      }
    }
  });
}

// Log actions helper
function addLog(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${timestamp}] ${message}`;
  logsBox.appendChild(entry);
  logsBox.scrollTop = logsBox.scrollHeight;
}

// Clean Data Trigger
cleanBtn.addEventListener('click', () => {
  addLog("Executing data cleaning pipeline...", "info");
  
  // Clone raw data to start cleaning
  let pipelineData = JSON.parse(JSON.stringify(rawData));
  const logs = [];
  
  // 1. Remove Duplicates
  if (dedupSwitch.checked) {
    const initialCount = pipelineData.length;
    const seen = new Set();
    pipelineData = pipelineData.filter(row => {
      const rowStr = JSON.stringify(row);
      if (seen.has(rowStr)) {
        return false;
      }
      seen.add(rowStr);
      return true;
    });
    const removedCount = initialCount - pipelineData.length;
    if (removedCount > 0) {
      logs.push(`Removed ${removedCount} duplicate rows.`);
      addLog(`Removed ${removedCount} duplicate rows.`, "info");
    } else {
      logs.push("No duplicate rows found.");
    }
  }
  
  // Calculate average, median, mode values for numeric & categorical columns in advance
  const columnStats = calculateColumnStats(pipelineData);
  
  // 2. Iterate each row and column for formatting & imputations
  const missingStrategyVal = missingStrategy.value;
  const casingVal = casingStrategy.value;
  const dateNormVal = dateNormSwitch.checked;
  const spellingVal = spellingSwitch.checked;
  
  let numericCoercedCount = 0;
  let imputedMissingCount = 0;
  let normalizedDatesCount = 0;
  let spellingTyposCorrected = 0;
  
  pipelineData.forEach((row, rowIndex) => {
    columns.forEach(col => {
      let val = row[col];
      
      // Trim strings
      if (typeof val === 'string') {
        val = val.trim();
        row[col] = val;
      }
      
      // Check if numeric column is currently text
      const isNumericCol = checkIsNumericColumn(col);
      if (isNumericCol && val !== undefined && val !== null && val !== '') {
        if (isNaN(val)) {
          // Try standardizing word-numbers or removing signs
          if (String(val).toLowerCase() === 'four') { val = 4; numericCoercedCount++; }
          else { val = NaN; numericCoercedCount++; } // Coerce "N/A" or garbage to NaN
          row[col] = val;
        } else {
          row[col] = Number(val);
        }
      }
      
      // Standardize casing (excluding emails & dates)
      if (typeof val === 'string' && !col.toLowerCase().includes('email') && !col.toLowerCase().includes('date')) {
        if (casingVal === 'title') {
          row[col] = toTitleCase(val);
        } else if (casingVal === 'upper') {
          row[col] = val.toUpperCase();
        } else if (casingVal === 'lower') {
          row[col] = val.toLowerCase();
        }
      }
      
      // Specific spelling typo correction (like Category: Electonics -> Electronics)
      if (spellingVal && typeof val === 'string') {
        if (col.toLowerCase() === 'category') {
          const cat = val.toLowerCase().replace(/\s+/g, '');
          if (cat === 'electonics' || cat === 'electronics') {
            row[col] = 'Electronics';
            if (val !== 'Electronics') spellingTyposCorrected++;
          } else if (cat === 'officesupplies') {
            row[col] = 'Office Supplies';
            if (val !== 'Office Supplies') spellingTyposCorrected++;
          }
        }
        else if (col.toLowerCase() === 'country') {
          const c = val.toLowerCase().replace(/[^a-z]/g, '');
          if (c === 'usa' || c === 'unitedstates') {
            row[col] = 'United States';
            if (val !== 'United States') spellingTyposCorrected++;
          } else if (c === 'uk' || c === 'unitedkingdom') {
            row[col] = 'United Kingdom';
            if (val !== 'United Kingdom') spellingTyposCorrected++;
          }
        }
      }
      
      // Normalizing Email Casing
      if (col.toLowerCase().includes('email') && typeof val === 'string') {
        row[col] = val.toLowerCase();
      }
      
      // Normalize Dates
      if (dateNormVal && col.toLowerCase().includes('date') && val !== undefined && val !== null && val !== '') {
        const standardDate = parseAndNormalizeDate(val);
        if (standardDate) {
          if (val !== standardDate) normalizedDatesCount++;
          row[col] = standardDate;
        }
      }
      
      // Impute Missing Value
      const isEmpty = (row[col] === undefined || row[col] === null || String(row[col]) === '' || String(row[col]).toLowerCase() === 'nan' || String(row[col]).toLowerCase() === 'n/a');
      if (isEmpty) {
        imputedMissingCount++;
        if (isNumericCol) {
          if (missingStrategyVal === 'mean') row[col] = columnStats[col].mean;
          else if (missingStrategyVal === 'median') row[col] = columnStats[col].median;
          else if (missingStrategyVal === 'zero') row[col] = 0;
          else if (missingStrategyVal === 'drop') row[col] = null; // Mark to drop later
        } else if (col.toLowerCase().includes('date')) {
          // Date forward-fill / backward-fill logic (take previous row value)
          if (rowIndex > 0 && pipelineData[rowIndex-1][col]) {
            row[col] = pipelineData[rowIndex-1][col];
          } else {
            row[col] = "2026-06-01"; // Fallback default
          }
        } else {
          // Categorical Mode/Default
          if (missingStrategyVal === 'drop') row[col] = null;
          else {
            row[col] = columnStats[col].mode || "Unknown";
          }
        }
      }
    });
  });
  
  // Drop rows if drop strategy was selected and cells are null
  if (missingStrategyVal === 'drop') {
    const countBeforeDrop = pipelineData.length;
    pipelineData = pipelineData.filter(row => {
      return !columns.some(col => row[col] === null);
    });
    const droppedCount = countBeforeDrop - pipelineData.length;
    if (droppedCount > 0) {
      addLog(`Dropped ${droppedCount} rows containing missing values.`, "info");
      logs.push(`Dropped ${droppedCount} rows containing missing values.`);
    }
  }
  
  // Save to cleaned global variable
  cleanedData = pipelineData;
  
  // Re-run health checks on cleaned dataset
  analyzeDataHealth(cleanedData, false);
  updateMetricsDisplay(dataQualityMetrics);
  
  // Add pipeline results to logs box
  if (numericCoercedCount > 0) addLog(`Coerced ${numericCoercedCount} messy cells to numeric representation.`, "info");
  if (imputedMissingCount > 0) addLog(`Imputed ${imputedMissingCount} missing cells using '${missingStrategyVal}' strategy.`, "info");
  if (normalizedDatesCount > 0) addLog(`Normalized ${normalizedDatesCount} date formats.`, "info");
  if (spellingTyposCorrected > 0) addLog(`Corrected ${spellingTyposCorrected} categorical spelling inconsistencies.`, "info");
  
  addLog("Data cleaning execution complete.", "info");
  
  // Activate clean preview tab
  setActiveTab('clean');
  renderTable(cleanedData, 'clean');
});

// Calculate metrics (mean, median, mode) for a column
function calculateColumnStats(data) {
  const stats = {};
  
  columns.forEach(col => {
    const isNumeric = checkIsNumericColumn(col);
    const values = data
      .map(row => row[col])
      .filter(v => v !== undefined && v !== null && String(v).trim() !== '' && String(v).toLowerCase() !== 'n/a');
      
    if (isNumeric) {
      const numValues = values.map(Number).filter(v => !isNaN(v));
      if (numValues.length > 0) {
        numValues.sort((a, b) => a - b);
        const mean = numValues.reduce((a, b) => a + b, 0) / numValues.length;
        const median = numValues[Math.floor(numValues.length / 2)];
        stats[col] = {
          mean: Math.round(mean * 100) / 100,
          median: Math.round(median * 100) / 100
        };
      } else {
        stats[col] = { mean: 0, median: 0 };
      }
    } else {
      // Find mode
      const frequencies = {};
      let mode = "";
      let maxFreq = 0;
      
      values.forEach(val => {
        const v = String(val).trim();
        frequencies[v] = (frequencies[v] || 0) + 1;
        if (frequencies[v] > maxFreq) {
          maxFreq = frequencies[v];
          mode = v;
        }
      });
      
      stats[col] = { mode: mode || "Unknown" };
    }
  });
  
  return stats;
}

// Check if a column has mostly numeric headers/values
function checkIsNumericColumn(col) {
  const lowerCol = col.toLowerCase();
  if (lowerCol.includes('id') || lowerCol.includes('date') || lowerCol.includes('email') || lowerCol.includes('name') || lowerCol.includes('category') || lowerCol.includes('country')) {
    return false;
  }
  
  // Check the actual records in the rawData
  const nonNulls = rawData.map(r => r[col]).filter(v => v !== undefined && v !== null && String(v).trim() !== '');
  if (nonNulls.length === 0) return false;
  
  let numberCount = 0;
  nonNulls.forEach(val => {
    if (!isNaN(Number(val)) || String(val).toLowerCase() === 'four') {
      numberCount++;
    }
  });
  
  return (numberCount / nonNulls.length) > 0.5;
}

// Convert string to Title Case
function toTitleCase(str) {
  return str.toLowerCase().split(' ').map(word => {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(' ');
}

// Standardize Date strings to YYYY-MM-DD
function parseAndNormalizeDate(dateStr) {
  if (!dateStr) return null;
  
  // Clean string
  let cleanStr = String(dateStr).trim();
  
  // Check if already in standard YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
    return cleanStr;
  }
  
  // Try custom parsing
  // 1. Format: MM/DD/YYYY or DD-MM-YYYY
  let parts = cleanStr.split(/[\/\-]/);
  if (parts.length === 3) {
    let p0 = parseInt(parts[0], 10);
    let p1 = parseInt(parts[1], 10);
    let p2 = parseInt(parts[2], 10);
    
    // Check if YYYY is at the end or start
    if (parts[2].length === 4) {
      // MM/DD/YYYY or DD/MM/YYYY
      // Let's assume MM/DD/YYYY if MM <= 12, or default to standard JS date interpretation
      let dateObj = new Date(p2, p0 - 1, p1);
      if (!isNaN(dateObj.getTime())) {
        return formatDateObj(dateObj);
      }
    } else if (parts[0].length === 4) {
      // YYYY/MM/DD
      let dateObj = new Date(p0, p1 - 1, p2);
      if (!isNaN(dateObj.getTime())) {
        return formatDateObj(dateObj);
      }
    } else if (parts[2].length === 2) {
      // DD-MM-YY (e.g. 12-06-26)
      // Assume 2000s
      let year = 2000 + p2;
      let dateObj = new Date(year, p1 - 1, p0);
      if (!isNaN(dateObj.getTime())) {
        return formatDateObj(dateObj);
      }
    }
  }
  
  // Try standard JS parser (e.g., "June 4 2026")
  let timestamp = Date.parse(cleanStr);
  if (!isNaN(timestamp)) {
    return formatDateObj(new Date(timestamp));
  }
  
  return null;
}

function formatDateObj(date) {
  const yyyy = date.getFullYear();
  let mm = date.getMonth() + 1;
  let dd = date.getDate();
  
  if (mm < 10) mm = '0' + mm;
  if (dd < 10) dd = '0' + dd;
  
  return `${yyyy}-${mm}-${dd}`;
}

// Download Cleansed CSV
downloadCsvBtn.addEventListener('click', () => {
  if (cleanedData.length === 0) return;
  
  addLog("Downloading cleaned CSV...", "info");
  const csv = Papa.unparse(cleanedData);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `cleaned_${fileInfo.name.replace(/\.[^/.]+$/, "")}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// Download Cleansed Excel Sheet
downloadExcelBtn.addEventListener('click', () => {
  if (cleanedData.length === 0) return;
  
  addLog("Downloading cleaned Excel...", "info");
  try {
    const worksheet = XLSX.utils.json_to_sheet(cleanedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "CleanedData");
    
    // Buffer
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `cleaned_${fileInfo.name.replace(/\.[^/.]+$/, "")}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    addLog(`Excel creation error: ${error.message}`, "err");
    alert("Error downloading Excel sheet.");
  }
});

// PDF Generation script
downloadPdfBtn.addEventListener('click', generatePdfReport);

function generatePdfReport() {
  addLog("Compiling Executive PDF Summary Report...", "info");
  
  // Construct a hidden container that will layout the report elegantly
  const reportDiv = document.createElement('div');
  reportDiv.id = 'pdf-report-container';
  
  // Header
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  reportDiv.innerHTML = `
    <div class="report-header">
      <div>
        <h1>Clarify.IO Report</h1>
        <p style="color: #6b7280; font-size: 0.85rem; margin-top: 0.25rem;">Data Preprocessing & Reporting Automation Summary</p>
      </div>
      <div style="text-align: right;">
        <span style="font-weight: 700; color: #6d28d9;">Automated Run Report</span>
        <p style="color: #6b7280; font-size: 0.85rem; margin-top: 0.25rem;">Date: ${dateStr}</p>
      </div>
    </div>
    
    <div class="report-section">
      <h2>1. Dataset Executive Summary</h2>
      <p style="font-size: 0.9rem; color: #4b5563; margin-bottom: 1.25rem;">
        This automated data quality assessment reports the workflow steps applied to clean the input file <strong>${fileInfo.name}</strong>.
      </p>
      
      <div class="report-stats-grid">
        <div class="report-stat-card">
          <div class="report-stat-val">${dataQualityMetrics.qualityScore}%</div>
          <div class="report-stat-lbl">Quality Score</div>
        </div>
        <div class="report-stat-card">
          <div class="report-stat-val">${cleanedData.length}</div>
          <div class="report-stat-lbl">Cleaned Rows</div>
        </div>
        <div class="report-stat-card">
          <div class="report-stat-val">${rawData.length - cleanedData.length}</div>
          <div class="report-stat-lbl">Duplicates Removed</div>
        </div>
        <div class="report-stat-card">
          <div class="report-stat-val">${dataQualityMetrics.totalMissing}</div>
          <div class="report-stat-lbl">Missing Values Cleared</div>
        </div>
      </div>
    </div>
    
    <div class="report-section">
      <h2>2. Applied Preprocessing Actions</h2>
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 1.25rem;">
        <div class="report-bullet">⚙️ <strong>Deduplication:</strong> Exact duplicates checked and purged from dataset.</div>
        <div class="report-bullet">⚙️ <strong>Missing Value Strategy:</strong> Numerical columns filled using the ${missingStrategy.value.toUpperCase()} value; categorical values populated with Mode categories.</div>
        <div class="report-bullet">⚙️ <strong>Casing Standardization:</strong> Strings standardized to ${casingStrategy.value.toUpperCase()} case format.</div>
        <div class="report-bullet">⚙️ <strong>Formatting Normalization:</strong> Extraneous whitespace removed, email addresses coerced to lowercase, and inconsistent date structures normalized to YYYY-MM-DD.</div>
        <div class="report-bullet">⚙️ <strong>Categorical Synonyms & Typos:</strong> Rectified common spelling variations in category columns.</div>
      </div>
    </div>

    <div class="report-section">
      <h2>3. Column-by-Column Completeness Health</h2>
      <p style="font-size: 0.85rem; color: #6b7280; margin-bottom: 1rem;">
        Summary table displaying cells that required cleanup actions:
      </p>
      <table style="width: 100%; font-size: 0.8rem; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="border-bottom: 2px solid #e5e7eb; background: #f3f4f6;">
            <th style="padding: 0.6rem; color: #374151;">Column Name</th>
            <th style="padding: 0.6rem; color: #374151; text-align: right;">Missing Values Filled</th>
            <th style="padding: 0.6rem; color: #374151; text-align: right;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${columns.map(col => {
            const count = dataQualityMetrics.missingCounts[col] || 0;
            return `
              <tr style="border-bottom: 1px solid #f3f4f6;">
                <td style="padding: 0.6rem; font-weight: 500;">${col}</td>
                <td style="padding: 0.6rem; text-align: right;">${count}</td>
                <td style="padding: 0.6rem; text-align: right; color: ${count > 0 ? '#b45309' : '#047857'}; font-weight: bold;">
                  ${count > 0 ? '⚠️ Rectified' : '✓ Healthy'}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
    
    <div style="margin-top: 3rem; text-align: center; border-top: 1px solid #e5e7eb; padding-top: 1.5rem; font-size: 0.75rem; color: #9ca3af;">
      Report generated automatically by Clarify.IO. Keep your data clean and insights clear.
    </div>
  `;
  
  // Append to body temporarily
  document.body.appendChild(reportDiv);
  
  const options = {
    margin: [0.5, 0.5, 0.5, 0.5],
    filename: `clarify_assessment_report_${fileInfo.name.replace(/\.[^/.]+$/, "")}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };
  
  html2pdf().set(options).from(reportDiv).save().then(() => {
    document.body.removeChild(reportDiv);
    addLog("Executive PDF report generated and downloaded successfully.", "info");
  }).catch(error => {
    document.body.removeChild(reportDiv);
    addLog(`Failed generating PDF: ${error.message}`, "err");
  });
}
