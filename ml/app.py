from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os, traceback

load_dotenv()
app = Flask(__name__)
CORS(app)

@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'service': 'DeviceCare ML API',
        'status': 'running',
        'models_ready': True,
        'endpoints': [
            'POST /predict/failure',
            'POST /predict/service-date',
            'POST /predict/repair-or-replace',
            'POST /predict/cost-forecast',
            'POST /predict/all'
        ]
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

def get_features(data):
    return {
        'age_months':              float(data.get('age_months', 0)),
        'purchase_price':          float(data.get('purchase_price', 10000)),
        'repair_count':            float(data.get('repair_count', 0)),
        'repair_cost_total':       float(data.get('repair_cost_total', 0)),
        'service_count':           float(data.get('service_count', 0)),
        'days_since_last_service': float(data.get('days_since_last_service', 0)),
        'warranty_active':         float(data.get('warranty_active', 0)),
        'category':                data.get('category', 'Other')
    }

@app.route('/predict/failure', methods=['POST'])
def failure():
    try:
        from models.predict import predict_failure
        return jsonify({'success': True, 'data': predict_failure(get_features(request.json or {}))})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e), 'trace': traceback.format_exc()}), 500

@app.route('/predict/service-date', methods=['POST'])
def service_date():
    try:
        from models.predict import predict_service_date
        return jsonify({'success': True, 'data': predict_service_date(get_features(request.json or {}))})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/predict/repair-or-replace', methods=['POST'])
def repair_replace():
    try:
        from models.predict import predict_repair_or_replace
        return jsonify({'success': True, 'data': predict_repair_or_replace(get_features(request.json or {}))})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/predict/cost-forecast', methods=['POST'])
def cost_forecast():
    try:
        from models.predict import predict_cost_forecast
        return jsonify({'success': True, 'data': predict_cost_forecast(get_features(request.json or {}))})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/predict/all', methods=['POST'])
def predict_all():
    try:
        from models.predict import (predict_failure, predict_service_date,
                                    predict_repair_or_replace, predict_cost_forecast)
        data = get_features(request.json or {})
        return jsonify({'success': True, 'data': {
            'failure':        predict_failure(data),
            'service_date':   predict_service_date(data),
            'repair_replace': predict_repair_or_replace(data),
            'cost_forecast':  predict_cost_forecast(data)
        }})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e), 'trace': traceback.format_exc()}), 500

if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5001))
    print(f"🤖 ML API running on port {port}")
    app.run(debug=True, port=port)