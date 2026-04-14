import os
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, r2_score
import xgboost as xgb
import sys
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from data.sample_data_clean import load_sample_data

# Create saved_models dir
os.makedirs('../saved_models', exist_ok=True)

# Load real data
print('Loading real data...')
train_df = load_sample_data('train')
test_df = load_sample_data('test')

# Features and targets matching app.py
feature_cols = ['age_months', 'purchase_price', 'repair_count', 'repair_cost_total', 
                'service_count', 'days_since_last_service', 'warranty_active']
cat_col = 'category'

# Encode category
le = LabelEncoder()
train_df[cat_col + '_encoded'] = le.fit_transform(train_df[cat_col])
test_df[cat_col + '_encoded'] = le.transform(test_df[cat_col])
feature_cols += [cat_col + '_encoded']

X_train = train_df[feature_cols]
y_failure_train = (train_df['failure_risk'] > 0.5).astype(int)
y_service_train = train_df['days_to_service']
y_repair_train = train_df['repair_replace'].astype(int)
y_cost_train = train_df['future_cost']

X_test = test_df[feature_cols]
y_failure_test = (test_df['failure_risk'] > 0.5).astype(int)
y_service_test = test_df['days_to_service']
y_repair_test = test_df['repair_replace'].astype(int)
y_cost_test = test_df['future_cost']

# Train models
print('Training XGBoost models on real data...')

# 1. Failure prediction (classifier)
failure_model = xgb.XGBClassifier(random_state=42)
failure_model.fit(X_train, y_failure_train)
joblib.dump(failure_model, '../saved_models/failure_model.pkl')
print(f'Failure model accuracy: {accuracy_score(y_failure_test, failure_model.predict(X_test)):.3f}')

# 2. Service date (regression)
service_model = xgb.XGBRegressor(random_state=42)
service_model.fit(X_train, y_service_train)
joblib.dump(service_model, '../saved_models/service_model.pkl')
print(f'Service model R2: {r2_score(y_service_test, service_model.predict(X_test)):.3f}')

# 3. Repair or replace (classifier)
repair_model = xgb.XGBClassifier(random_state=42)
repair_model.fit(X_train, y_repair_train)
joblib.dump(repair_model, '../saved_models/repair_model.pkl')
print(f'Repair model accuracy: {accuracy_score(y_repair_test, repair_model.predict(X_test)):.3f}')

# 4. Cost forecast (regression)
cost_model = xgb.XGBRegressor(random_state=42)
cost_model.fit(X_train, y_cost_train)
joblib.dump(cost_model, '../saved_models/cost_model.pkl')
print(f'Cost model R2: {r2_score(y_cost_test, cost_model.predict(X_test)):.3f}')

joblib.dump(le, '../saved_models/label_encoder.pkl')
print('All models trained and saved using real NASA CMAPSS dataset!')
print('Ready for prediction in app.py')
