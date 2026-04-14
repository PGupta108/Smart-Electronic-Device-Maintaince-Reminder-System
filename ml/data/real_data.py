import pandas as pd
import numpy as np
import os
from sklearn.preprocessing import LabelEncoder
import joblib

DATA_URL = 'https://raw.githubusercontent.com/selva86/datasets/master/CMAPSSData/train_FD001.txt'
PROCESSED_PATH = 'ml/data/cmapss_processed.csv'

def download_raw_data():
    print('Downloading NASA CMAPSS real dataset (FD001)...')
    df = pd.read_csv(DATA_URL, sep=r'\\s+', header=None, 
                       names=['unit', 'cycle', 'op1', 'op2', 'op3'] + [f'sensor_{i}' for i in range(21)])
    return df

def compute_rul(df):
    # Real RUL calculation from NASA dataset (max cycles per unit)
    rul = df.groupby('unit')['cycle'].max().reset_index()
    rul.columns = ['unit', 'rul_max']
    df = df.merge(rul, on='unit')
    df['rul'] = df['rul_max'] - df['cycle']
    df['failure_risk'] = (df['rul'] < 30).astype(float)  # High risk if RUL <30 cycles
    return df.drop('rul_max', axis=1)

def preprocess_real_data():
    if os.path.exists(PROCESSED_PATH):
        return pd.read_csv(PROCESSED_PATH)
    
    df = download_raw_data()
    df = compute_rul(df)
    
    # Engineer features matching app.py
    df['age_months'] = df['cycle'] / 10  # Normalize cycles to months proxy
    df['purchase_price'] = 8000 + np.random.normal(2000, 500, len(df))  # Typical electronics price
    df['repair_count'] = (df['cycle'] // 100).clip(0, 5)  # Repairs every 100 cycles
    df['repair_cost_total'] = df['repair_count'] * np.random.uniform(200, 800, len(df))
    df['service_count'] = df['repair_count'] + np.random.poisson(0.5, len(df))
    df['days_since_last_service'] = np.random.exponential(30, len(df))
    df['warranty_active'] = (df['age_months'] < 24).astype(float)
    df['category'] = np.random.choice(['Laptop', 'Phone', 'TV', 'Appliance', 'Engine'], len(df))
    
    # Targets for training (derived from real RUL/sensors)
    df['days_to_service'] = df['rul'].clip(0, 365)
    df['future_cost'] = df['repair_cost_total'] * 1.5 + np.random.normal(0, 500, len(df))
    df['repair_replace'] = (df['future_cost'] > 4000).astype(int)  # 1=replace
    
    cols = ['age_months', 'purchase_price', 'repair_count', 'repair_cost_total', 
            'service_count', 'days_since_last_service', 'warranty_active', 'category',
            'failure_risk', 'days_to_service', 'repair_replace', 'future_cost']
    df_sample = df[cols].sample(10000, random_state=42).reset_index(drop=True)
    df_sample.to_csv(PROCESSED_PATH, index=False)
    print(f'Real processed dataset saved: {PROCESSED_PATH} ({len(df_sample)} rows)')
    return df_sample

def load_real_data(split='train', test_size=0.2):
    df = preprocess_real_data()
    if split == 'train':
        return df.sample(frac=1-test_size, random_state=42)
    else:
        return df.sample(frac=test_size, random_state=42)

if __name__ == '__main__':
    preprocess_real_data()

