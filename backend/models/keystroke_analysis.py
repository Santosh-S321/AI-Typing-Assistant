import re
from collections import defaultdict

def analyze_typing_session(keystroke_log, final_text):
    """
    Analyzes raw keystroke logs against the final text to calculate WPM and Error Rate.

    Args:
        keystroke_log (list): List of {'key', 'type', 'time', 'textLength', 'keyCode'} dictionaries.
        final_text (str): The complete text in the textarea after the space was pressed.

    Returns:
        dict: Calculated metrics {wpm, errorRate}.
    """
    
    # --- 1. Calculate Total Time ---
    if not keystroke_log:
        return {'wpm': 0, 'errorRate': 0}

    # Find the first key down event time and the last key up event time
    start_time = min(log['time'] for log in keystroke_log if log['type'] == 'down')
    end_time = max(log['time'] for log in keystroke_log if log['type'] == 'up')
    
    # Time in minutes (converted from milliseconds)
    time_in_minutes = (end_time - start_time) / 60000.0

    if time_in_minutes <= 0.01:
        time_in_minutes = 0.01
        
    # --- 2. Count Key Presses and Errors ---
    
    # Typed characters (excluding Backspace and modifiers, using key length check)
    typed_keys = [log for log in keystroke_log if log['type'] == 'down' and len(log['key']) <= 1 and log['key'] != 'Backspace']
    
    backspace_count = sum(1 for log in keystroke_log if log['key'] == 'Backspace' and log['type'] == 'down')

    # Total characters that contributed to typing (typed keys + backspaces)
    total_typed_actions = len(typed_keys) + backspace_count
    
    # --- 3. Calculate WPM and Error Rate ---
    
    # WPM based on standard definition: (Total words in final text) / Time in minutes
    final_word_count = len(final_text.split())
    
    if final_word_count == 0:
        net_wpm = 0
    else:
        net_wpm = final_word_count / time_in_minutes
        
    # Error Rate proxy: Backspaces relative to total actions (a sign of correction effort)
    if total_typed_actions == 0:
        error_rate = 0
    else:
        error_rate = backspace_count / total_typed_actions

    return {
        'wpm': net_wpm,
        'errorRate': error_rate
    }
