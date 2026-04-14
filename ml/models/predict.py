import joblib
import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder

MODEL_DIR = 'saved_models'

def load_models():
    failure_model = joblib.load(f'{MODEL_DIR}/failure_model.pkl')
    service_model = joblib.load(f'{MODEL_DIR}/service_model.pkl')
    repair_model = joblib.load(f'{MODEL_DIR}/repair_model.pkl')
    cost_model = joblib.load(f'{MODEL_DIR}/cost_model.pkl')
    le = joblib.load(f'{MODEL_DIR}/label_encoder.pkl')
    return failure_model, service_model, repair_model, cost_model, le

def prepare_features(data, le):
    features = {
        'age_months': data['age_months'],
        'purchase_price': data['purchase_price'],
        'repair_count': data['repair_count'],
        'repair_cost_total': data['repair_cost_total'],
        'service_count': data['service_count'],
        'days_since_last_service': data['days_since_last_service'],
        'warranty_active': data['warranty_active'],
        'category_encoded': le.transform([data.get('category', 'Other')])[0]
    }
    return pd.DataFrame([features])

def predict_failure(features):
    failure_model, _, _, _, le = load_models()
    X = prepare_features(features, le)
    prob = failure_model.predict_proba(X)[0][1]
    return {'failure_probability': float(prob)}

def predict_service_date(features):
    _, service_model, _, _, le = load_models()
    X = prepare_features(features, le)
    days = service_model.predict(X)[0]
    return {'predicted_service_days': max(0, float(days))}

def predict_repair_or_replace(features):
    _, _, repair_model, _, le = load_models()
    X = prepare_features(features, le)
    prob_replace = repair_model.predict_proba(X)[0][1]
    decision = 'replace' if prob_replace > 0.5 else 'repair'
    return {'decision': decision, 'confidence': float(prob_replace)}

def predict_cost_forecast(features):
    _, _, _, cost_model, le = load_models()
    X = prepare_features(features, le)
    cost = cost_model.predict(X)[0]
    return {'predicted_cost': max(0, float(cost))}

if __name__ == '__main__':
    sample = {'age_months': 12, 'purchase_price': 10000, 'repair_count': 1, 'repair_cost_total': 500,
              'service_count': 2, 'days_since_last_service': 30, 'warranty_active': 1, 'category': 'Laptop'}
    print('Sample predictions with real models:')
    print(predict_failure(sample))
    print(predict_service_date(sample))
    print(predict_repair_or_replace(sample))
    print(predict_cost_forecast(sample))

