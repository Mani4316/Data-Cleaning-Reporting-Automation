#!/usr/bin/env python3
"""
Data Cleaning & Reporting Automation Script
Author: Antigravity AI
Version: 1.0.0
Description: Automates cleaning tasks (deduplication, text standardization,
             missing value imputation, date parsing, numeric coercion)
             and prints a data health report. Safe ASCII version.
"""

import os
import sys
import argparse
import pandas as pd
import numpy as np

def calculate_quality_score(df, initial=True):
    """Calculates a simple quality score from 0 to 100."""
    if df.empty:
        return 0
    
    total_cells = df.size
    missing_cells = df.isnull().sum().sum()
    
    # Calculate duplicate percentage
    total_rows = len(df)
    duplicate_rows = df.duplicated().sum()
    
    missing_penalty = (missing_cells / total_cells) * 50 if total_cells > 0 else 0
    duplicate_penalty = (duplicate_rows / total_rows) * 50 if total_rows > 0 else 0
    
    score = max(0, min(100, 100 - (missing_penalty + duplicate_penalty)))
    return round(score, 1)

def normalize_dates(series):
    """Tries parsing various date formats and outputs as YYYY-MM-DD strings."""
    parsed = pd.to_datetime(series, errors='coerce')
    return parsed.dt.strftime('%Y-%m-%d')

def clean_data(input_path, output_path=None, deduplicate=True, missing_strategy='median', casing='title', norm_dates=True):
    print("=" * 60)
    print(f"STARTING DATA CLEANING PIPELINE FOR: {os.path.basename(input_path)}")
    print("=" * 60)
    
    # 1. Load Data
    ext = os.path.splitext(input_path)[1].lower()
    try:
        if ext == '.csv':
            df = pd.read_csv(input_path)
        elif ext in ['.xlsx', '.xls']:
            df = pd.read_excel(input_path)
        else:
            print(f"[ERROR] Unsupported file format '{ext}'. Must be CSV or Excel (.xlsx, .xls)")
            sys.exit(1)
    except Exception as e:
        print(f"[ERROR] Error loading file: {e}")
        sys.exit(1)
        
    initial_rows, initial_cols = df.shape
    initial_missing = df.isnull().sum().to_dict()
    initial_duplicates = df.duplicated().sum()
    initial_score = calculate_quality_score(df, initial=True)
    
    print(f"[OK] Loaded dataset successfully. Shape: {initial_rows} rows, {initial_cols} columns")
    print(f"[OK] Initial Quality Score: {initial_score}/100")
    print(f"[OK] Initial Duplicate Rows: {initial_duplicates}")
    print(f"[OK] Missing values per column: {initial_missing}\n")
    
    cleaned_df = df.copy()
    report_log = []
    
    # 2. Remove Duplicates
    if deduplicate:
        dups_count = cleaned_df.duplicated().sum()
        if dups_count > 0:
            cleaned_df = cleaned_df.drop_duplicates()
            report_log.append(f"[OK] Removed {dups_count} duplicate rows.")
        else:
            report_log.append("[OK] No duplicate rows found to remove.")
            
    # Detect column types
    for col in cleaned_df.columns:
        if cleaned_df[col].dtype == 'object':
            cleaned_df[col] = cleaned_df[col].apply(lambda x: x.strip() if isinstance(x, str) else x)
            
            # Check if it looks numeric but has some messy values
            non_null = cleaned_df[col].dropna()
            if len(non_null) > 0:
                coerced = pd.to_numeric(non_null, errors='coerce')
                valid_num_pct = coerced.notnull().sum() / len(non_null)
                if valid_num_pct > 0.5:
                    cleaned_df[col] = pd.to_numeric(cleaned_df[col], errors='coerce')
                    report_log.append(f"[OK] Coerced column '{col}' to numeric (converted invalid strings to NaN).")
    
    # 3. Handle Missing Values
    for col in cleaned_df.columns:
        null_count = cleaned_df[col].isnull().sum()
        if null_count > 0:
            if pd.api.types.is_numeric_dtype(cleaned_df[col]):
                if missing_strategy == 'mean':
                    fill_val = cleaned_df[col].mean()
                    cleaned_df[col] = cleaned_df[col].fillna(round(fill_val, 2))
                    report_log.append(f"[OK] Filled {null_count} missing numeric values in '{col}' with Mean: {round(fill_val, 2)}")
                elif missing_strategy == 'median':
                    fill_val = cleaned_df[col].median()
                    cleaned_df[col] = cleaned_df[col].fillna(round(fill_val, 2))
                    report_log.append(f"[OK] Filled {null_count} missing numeric values in '{col}' with Median: {round(fill_val, 2)}")
                elif missing_strategy == 'zero':
                    cleaned_df[col] = cleaned_df[col].fillna(0)
                    report_log.append(f"[OK] Filled {null_count} missing numeric values in '{col}' with 0")
            elif pd.api.types.is_datetime64_any_dtype(cleaned_df[col]) or 'date' in col.lower():
                cleaned_df[col] = cleaned_df[col].ffill().bfill()
                report_log.append(f"[OK] Filled {null_count} missing dates in '{col}' using forward/backward fill.")
            else:
                mode_val = cleaned_df[col].mode()
                fill_val = mode_val[0] if not mode_val.empty else "Unknown"
                cleaned_df[col] = cleaned_df[col].fillna(fill_val)
                report_log.append(f"[OK] Filled {null_count} missing categorical values in '{col}' with Mode: '{fill_val}'")
                
    # 4. Standardize Text Casing
    for col in cleaned_df.columns:
        if cleaned_df[col].dtype == 'object' and not 'date' in col.lower() and not 'email' in col.lower():
            if casing == 'title':
                cleaned_df[col] = cleaned_df[col].apply(lambda x: str(x).title() if isinstance(x, str) else x)
            elif casing == 'upper':
                cleaned_df[col] = cleaned_df[col].apply(lambda x: str(x).upper() if isinstance(x, str) else x)
            elif casing == 'lower':
                cleaned_df[col] = cleaned_df[col].apply(lambda x: str(x).lower() if isinstance(x, str) else x)
    if casing != 'none':
        report_log.append(f"[OK] Standardized text columns casing to: {casing.capitalize()} Case.")

    # Special handling for email
    for col in cleaned_df.columns:
        if 'email' in col.lower() and cleaned_df[col].dtype == 'object':
            cleaned_df[col] = cleaned_df[col].apply(lambda x: str(x).lower().strip() if isinstance(x, str) else x)
            report_log.append(f"[OK] Normalized email casing and spaces in '{col}'.")

    # 5. Normalize Dates
    if norm_dates:
        for col in cleaned_df.columns:
            if 'date' in col.lower():
                try:
                    cleaned_df[col] = normalize_dates(cleaned_df[col])
                    report_log.append(f"[OK] Normalized dates in column '{col}' to YYYY-MM-DD.")
                except Exception as ex:
                    report_log.append(f"[WARNING] Could not normalize date format in '{col}': {ex}")

    # Specific category clean-ups
    for col in cleaned_df.columns:
        if col.lower() == 'category' and cleaned_df[col].dtype == 'object':
            mapping = {
                'Electonics': 'Electronics',
                'Electronics': 'Electronics',
                'Office Supplies': 'Office Supplies',
            }
            cleaned_df[col] = cleaned_df[col].replace(mapping)
            report_log.append(f"[OK] Normalized categorical values in '{col}' (fixed 'Electonics' to 'Electronics').")
        elif col.lower() == 'country' and cleaned_df[col].dtype == 'object':
            country_map = {
                'Usa': 'United States',
                'U.S.A.': 'United States',
                'United States': 'United States',
                'Uk': 'United Kingdom',
                'United Kingdom': 'United Kingdom',
                'Canada': 'Canada'
            }
            cleaned_df[col] = cleaned_df[col].replace(country_map)
            report_log.append(f"[OK] Standardized country values in '{col}' to canonical names.")

    # 6. Save Data
    if not output_path:
        base, ext = os.path.splitext(input_path)
        output_path = f"{base}_cleaned{ext}"
        
    try:
        out_ext = os.path.splitext(output_path)[1].lower()
        if out_ext == '.csv':
            cleaned_df.to_csv(output_path, index=False)
        elif out_ext in ['.xlsx', '.xls']:
            cleaned_df.to_excel(output_path, index=False)
        else:
            cleaned_df.to_csv(output_path, index=False)
            output_path = f"{output_path}.csv"
        print(f"[OK] Exported cleaned file to: {output_path}")
    except Exception as e:
        print(f"[ERROR] Error saving cleaned file: {e}")
        sys.exit(1)
        
    final_rows, final_cols = cleaned_df.shape
    final_score = calculate_quality_score(cleaned_df, initial=False)
    
    print("\n" + "=" * 60)
    print("PIPELINE RUN SUMMARY")
    print("=" * 60)
    for log in report_log:
        print(log)
    print("-" * 60)
    print(f"* Initial Rows: {initial_rows}  -->  Cleaned Rows: {final_rows} (Removed {initial_rows - final_rows} rows)")
    print(f"* Quality Score: {initial_score}/100  -->  {final_score}/100 (Score increase: +{round(final_score - initial_score, 1)})")
    print("=" * 60)
    print("[SUCCESS] Process completed successfully!\n")

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Automate data cleaning and reporting workflows using pandas.")
    parser.add_argument("-i", "--input", required=True, help="Path to input messy CSV or Excel file.")
    parser.add_argument("-o", "--output", default=None, help="Path to export the cleaned CSV or Excel file.")
    parser.add_argument("--no-dedup", action="store_true", help="Skip duplicate row removal.")
    parser.add_argument("-s", "--strategy", choices=['mean', 'median', 'zero'], default='median',
                        help="Strategy to fill missing numeric data (default: median).")
    parser.add_argument("-c", "--casing", choices=['title', 'upper', 'lower', 'none'], default='title',
                        help="Standard text casing format (default: title).")
    parser.add_argument("--no-norm-dates", action="store_true", help="Skip date format normalization.")
    
    args = parser.parse_args()
    
    if not os.path.exists(args.input):
        print(f"[ERROR] Error: Input file '{args.input}' not found.")
        sys.exit(1)
        
    clean_data(
        input_path=args.input,
        output_path=args.output,
        deduplicate=not args.no_dedup,
        missing_strategy=args.strategy,
        casing=args.casing,
        norm_dates=not args.no_norm_dates
    )
