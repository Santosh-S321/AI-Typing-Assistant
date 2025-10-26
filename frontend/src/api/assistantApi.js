import axios from 'axios';

// The base URL where your Flask server is running
const API_BASE_URL = 'http://127.0.0.1:5000';

/**
 * Calls the /predict endpoint to get word suggestions.
 * @param {string} lastWord - The last word typed by the user.
 * @returns {Promise<string[]>} - A promise that resolves to an array of suggested words.
 */
export const getWordPredictions = async (lastWord, currentFragment) => { // <-- MODIFIED
    try {
        const response = await axios.post(`${API_BASE_URL}/predict`, {
            last_word: lastWord,
            current_fragment: currentFragment // <-- NEW LINE
        });
        return response.data.suggestions || [];
    } catch (error) {
        console.error("Error fetching word predictions:", error);
        return [];
    }
};

/**
 * Calls the /autocorrect endpoint to get a suggested correction.
 * @param {string} word - The word to check for spelling errors.
 * @returns {Promise<string|null>} - A promise that resolves to the corrected word or null.
 */
export const getAutocorrection = async (word) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/autocorrect`, {
            word: word
        });
        // The API returns { "original": "wrd", "correction": "wry" }
        return response.data.correction;
    } catch (error) {
        console.error("Error fetching autocorrection:", error);
        return null;
    }
};

// Next, you would implement the UI in TypingBox.js to use these functions.