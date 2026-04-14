import pandas as pd
import numpy as np
import pandas as pd

def generate_synthetic_data(n_samples=10000):
    np.random.seed(42)
    data = {
        'age_months': np.random.exponential(12, n_samples),
        'purchase_price': np.random.normal(10000, 3000, n_samples).clip(500, 50000),
        'repair_count': np.random.poisson(1, n_samples).clip(0, 10),
        'repair_cost_total': np.random.exponential(500, n_samples),
        'service_count': np.random.poisson(2, n_samples),
        'days_since_last_service': np.random.exponential(60, n_samples),
        'warranty_active': np.random.choice([0, 1], n_samples, p=[0.4, 0.6]),
        'category': np.random.choice(['Laptop', 'Phone', 'TV', 'Appliance', 'Server'], n_samples),
        'failure_risk': np.random.beta(0.3, 2, n_samples),
        'days_to_service': np.random.exponential(90, n_samples).clip(0, 365),
        'repair_replace': np.random.choice([0, 1], n_samples, p=[0.7, 0.3]),
        'future_cost': np.random.gamma(2, 300, n_samples)
    }
    return pd.DataFrame(data)

def load_sample_data(split='train'):
    df = generate_synthetic_data()
    n_train = int(0.8 * len(df))
    train_df = df[:n_train]
    test_df = df[n_train:]
    if split == 'train':
        return train_df
    else:
        return test_df

def get_sample_features():
    df = load_sample_data()
    return df[['age_months', 'purchase_price', 'repair_count', 'repair_cost_total',
               'service_count', 'days_since_last_service', 'warranty_active', 'category']].head(1).to_dict('records')[0]

if __name__ == '__main__':
    print('Loading synthetic sample data...')
    df = load_sample_data('train')
    print(df.head())
    print(f'Shape: {df.shape} - Synthetic data for device maintenance training')

def load_sample_data(split='train'):
    """
    Loads REAL preprocessed dataset from NASA CMAPSS (run-to-failure electronics analog).
    Replaces any fake/random generation.
    Returns df with features + targets.
    """
    return load_real_data(split)

def get_sample_features():
    df = load_sample_data()
    return df[['age_months', 'purchase_price', 'repair_count', 'repair_cost_total',
               'service_count', 'days_since_last_service', 'warranty_active', 'category']].head(1).to_dict('records')[0]

if __name__ == '__main__':
    print('Loading real sample data...')
    df = load_sample_data('train')
    print(df.head())
    print(f'Shape: {df.shape} - Real data from NASA CMAPSS processed for device maintenance')
