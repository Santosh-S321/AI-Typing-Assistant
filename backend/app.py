from flask import Flask, request, jsonify
from flask_cors import CORS
from models.nlp_model import assistant # Import the initialized assistant
from models.keystroke_analysis import analyze_typing_session

app = Flask(__name__)
CORS(app)

# --- API Endpoints ---

@app.route('/predict', methods=['POST'])
def predict_next_word():
    """Endpoint for predictive text: takes the last word and returns suggestions."""
    data = request.get_json()
    last_word = data.get('last_word', '<START>') # Default to start token if no word
    current_fragment = data.get('current_fragment', '') # <-- NEW LINE

    if not last_word:
        last_word = '<START>'

    # Get the top 3 predictions 
    suggestions = assistant.get_predictions(last_word, current_fragment, n=3)
    
    return jsonify({'suggestions': suggestions})


@app.route('/autocorrect', methods=['POST'])
def get_autocorrect():
    """Endpoint for real-time autocorrect."""
    data = request.get_json()
    word_to_check = data.get('word')
    
    if not word_to_check:
        return jsonify({'correction': None})

    # Get the best correction 
    correction_list = assistant.get_correction(word_to_check)
    correction = correction_list[0] if correction_list else None
    
    return jsonify({'original': word_to_check, 'correction': correction})


# --- Keystroke Statistics Endpoint (ADDED) ---
@app.route('/typing-stats', methods=['POST'])
def get_typing_stats():
    """Endpoint for Keystroke Dynamics analysis (speed, accuracy)."""
    data = request.get_json()
    keystroke_log = data.get('keystroke_log', [])
    final_text = data.get('final_text', '')

    # Analyze the data using the dedicated module
    stats = analyze_typing_session(keystroke_log, final_text)
    
    # Returns {wpm: X, errorRate: Y}
    return jsonify(stats)

if __name__ == '__main__':
    # Running the Flask app
    print("Starting Flask API server...")
    app.run(debug=True, port=5000) # Run on port 5000