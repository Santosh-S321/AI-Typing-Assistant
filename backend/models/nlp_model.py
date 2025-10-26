import nltk
from nltk.corpus import brown # A simple text corpus for demonstration
from nltk.util import ngrams
from collections import defaultdict, Counter
import Levenshtein # Library for calculating Levenshtein distance

# 1. Training a Simple Bigram Model (for Predictive Text)
def train_bigram_model():
    """Trains a basic bigram model for word prediction."""
    # Download the corpus if not already present
    try:
        nltk.data.find('corpora/brown')
    except nltk.downloader.DownloadError:
        nltk.download('brown')

    words = brown.words()
    # Create a dictionary to store word following counts
    model = defaultdict(lambda: Counter())

    # Generate bigrams (current word, next word)
    for w1, w2 in ngrams(words, 2, pad_left=True, pad_right=False, left_pad_symbol='<START>'):
        model[w1.lower()][w2.lower()] += 1

    # Normalize counts to get probabilities
    for w1 in model:
        total_count = float(sum(model[w1].values()))
        for w2 in model[w1]:
            model[w1][w2] /= total_count
            
    return model

# 2. Simple Autocorrect Logic (Levenshtein Distance)
# NOTE: This is a placeholder. A real system would use a better dictionary/corpus.
dictionary = set(w.lower() for w in brown.words() if w.isalpha())

def simple_autocorrect(word, n=1):
    """Suggests a correction for a misspelled word using Levenshtein distance."""
    if word.lower() in dictionary:
        return word # Already correct

    # Find the 'n' closest words in the dictionary
    suggestions = sorted(
        [(Levenshtein.distance(word.lower(), correct_word), correct_word) 
         for correct_word in dictionary],
        key=lambda x: x[0]
    )
    
    # Return the top 'n' suggestions
    return [s[1] for s in suggestions[:n]]


class TypingAssistant:
    def __init__(self):
        print("Training NLP Model...")
        self.bigram_model = train_bigram_model()
        print("NLP Model Ready.")

    def get_predictions(self, last_word, current_fragment="", n=5):
        """Returns the top 'n' word predictions based on the last typed word,
           filtered by the current fragment (prefix matching)."""
        
        # 1. Get raw N-gram predictions based on the last word
        raw_predictions = self.bigram_model[last_word.lower()].most_common()

        filtered_predictions = []
        
        # 2. Filter predictions using the current fragment (prefix matching)
        if current_fragment:
            fragment_lower = current_fragment.lower()
            
            for word, prob in raw_predictions:
                # Check if the predicted word starts with the fragment
                if word.startswith(fragment_lower):
                    filtered_predictions.append(word)
                
                # Stop if we have enough suggestions
                if len(filtered_predictions) >= n:
                    break
        else:
            # If no fragment, just return the top N raw predictions
            filtered_predictions = [word for word, prob in raw_predictions[:n]]

        return filtered_predictions

    def get_correction(self, word):
        """Returns the best autocorrection suggestion."""
        # This will be computationally heavy for a large dictionary; use sparingly
        return simple_autocorrect(word, n=1)

# Initialize the model once for the application
assistant = TypingAssistant()