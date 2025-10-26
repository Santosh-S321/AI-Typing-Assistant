import React, { useState, useEffect, useCallback, useRef } from 'react';
// These imports rely on your folder structure: frontend/src/api/ and frontend/src/components/
import { getWordPredictions, getAutocorrection } from '../api/assistantApi';
import PredictionsBar from './PredictionsBar'; 

// Check for Web Speech API support
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const TypingBox = () => {
    // --- State Declarations ---
    const [text, setText] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [currentWord, setCurrentWord] = useState('');
    const [isListening, setIsListening] = useState(false); 
    
    // Keystroke Dynamics States
    const [keyStrokeLog, setKeyStrokeLog] = useState([]);
    const [stats, setStats] = useState({ wpm: 0, errorRate: 0 }); 
    
    const textareaRef = useRef(null);
    const recognitionRef = useRef(null); 
    
    // --- Keystroke API Function ---
    const sendKeystrokeData = async (log, currentText) => {
        try {
            const response = await fetch('http://127.0.0.1:5000/typing-stats', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ keystroke_log: log, final_text: currentText }),
            });
            const data = await response.json();
            if (data.wpm !== undefined) {
                setStats({ wpm: data.wpm, errorRate: data.errorRate });
            }
        } catch (error) {
            console.error("Error sending keystroke data:", error);
        }
    };

    // --- Utility Functions ---

    /**
     * Extracts the last full word (or start token) and the current word fragment,
     * stripping punctuation from the LAST COMPLETE WORD for accurate prediction lookup.
     */
    const extractWords = useCallback((fullText) => {
        const lastSpaceIndex = fullText.lastIndexOf(' ');
        let currentFragment = fullText.substring(lastSpaceIndex + 1);
        
        let textBeforeFragment = fullText.substring(0, lastSpaceIndex + 1);
        
        const wordsBeforeFragment = textBeforeFragment.trim().split(/\s+/).filter(w => w.length > 0);
        let lastWord = wordsBeforeFragment[wordsBeforeFragment.length - 1] || '<START>';

        // Temporarily strip punctuation from the LAST COMPLETE WORD for the prediction lookup
        const cleanedLastWord = lastWord.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').toLowerCase();

        if (fullText.endsWith(' ')) {
             currentFragment = '';
        }
        
        // Return the CLEANED word for prediction/autocorrect lookup
        return { lastWord: cleanedLastWord, currentFragment };
    }, []);

    // --- ASR Setup ---
    useEffect(() => {
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.continuous = false; 
        recognition.interimResults = false; 
        recognition.lang = 'en-US'; 
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            
            // Append the transcribed text to the text area, ensuring a space separates it from existing text.
            setText(prevText => prevText + (prevText.endsWith(' ') || prevText.length === 0 ? '' : ' ') + transcript + ' ');
            setIsListening(false);
        };
        
        recognition.onerror = (event) => {
            console.error("Speech Recognition Error:", event.error);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognition) recognition.stop();
        };
    }, []);
    
    // --- API and Core Logic ---

    useEffect(() => {
        const { lastWord, currentFragment } = extractWords(text);
        setCurrentWord(currentFragment);

        // 1. Prediction Logic
        if (currentFragment.length >= 1 || text.endsWith(' ')) {
            const fetchPredictions = async () => {
                const wordForPrediction = lastWord; 
                
                if (wordForPrediction !== '<START>') {
                    const predictions = await getWordPredictions(wordForPrediction, currentFragment); 
                    setSuggestions(predictions);
                } else {
                    setSuggestions([]);
                }
            };
            fetchPredictions();
        } else {
            setSuggestions([]);
        }

        // 2. Autocorrect Logic (Safeguarded against punctuation)
        if (text.endsWith(' ') && text.trim().length > 0) {
             const wordsBeforeSpace = text.trim().split(/\s+/).filter(w => w.length > 0);
             
             const wordToCheckWithPunctuation = wordsBeforeSpace[wordsBeforeSpace.length - 1]; 
             
             if (wordToCheckWithPunctuation) {
                const cleanWordToCheck = wordToCheckWithPunctuation.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

                const checkAutocorrect = async () => {
                    const correctedWord = await getAutocorrection(cleanWordToCheck);
                    
                    if (correctedWord && correctedWord.length > 1 && correctedWord !== cleanWordToCheck.toLowerCase()) {
                        
                        const originalPunctuation = wordToCheckWithPunctuation.replace(cleanWordToCheck, '');
                        const escapedWord = wordToCheckWithPunctuation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                        const regex = new RegExp(`\\b${escapedWord}\\s*$`);
                        
                        const newText = text.replace(regex, `${correctedWord}${originalPunctuation} `);
                        setText(newText);
                    }
                };
                checkAutocorrect();
             }
        }

    }, [text, extractWords]);


    // --- Event Handlers ---

    const handleChange = (event) => {
        setText(event.target.value);
    };

    /**
     * Inserts the selected suggestion into the text box.
     */
    const handleSuggestionClick = (suggestion) => {
        let newText = text;
        
        if (currentWord.length > 0) {
            const startOfFragmentIndex = newText.length - currentWord.length;
            const textWithoutFragment = newText.substring(0, startOfFragmentIndex);
            
            newText = textWithoutFragment + suggestion + ' ';
        } else {
            newText += suggestion + ' ';
        }
        
        setText(newText);
        setSuggestions([]); 
        
        // Clear keystrokes associated with the fragment that was just replaced
        setKeyStrokeLog([]); 

        if (textareaRef.current) {
            setTimeout(() => {
                textareaRef.current.focus();
                textareaRef.current.selectionStart = newText.length;
                textareaRef.current.selectionEnd = newText.length;
            }, 0);
        }
    };

    // --- Keystroke Handlers ---

    const handleKeyDown = (event) => {
        // Log down events for printable keys and essential modifiers
        if (event.key.length === 1 || event.key === 'Backspace' || event.key === ' ') {
            const logEntry = {
                key: event.key,
                type: 'down',
                time: Date.now(),
                textLength: text.length,
                keyCode: event.keyCode || event.which 
            };
            setKeyStrokeLog(prevLog => [...prevLog, logEntry]);
        }
    };

    const handleKeyUp = (event) => {
        if (event.key.length === 1 || event.key === 'Backspace' || event.key === ' ') {
            const logEntry = {
                key: event.key,
                type: 'up',
                time: Date.now(),
                textLength: text.length,
                keyCode: event.keyCode || event.which
            };
            setKeyStrokeLog(prevLog => [...prevLog, logEntry]);

            // Trigger stats calculation after a complete word is typed (space bar release)
            if (event.key === ' ' && keyStrokeLog.length > 0) {
                // Pass the current text value for error checking on the backend
                sendKeystrokeData(keyStrokeLog, text); 
                setKeyStrokeLog([]); // Clear log for the next batch
            }
        }
    };


    // --- ASR Event Handler ---
    const handleSpeechClick = () => {
        if (!SpeechRecognition) {
            console.error("Web Speech API is not supported in this browser. Please use Chrome/Edge.");
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
        } else {
            // Add a space if the text area isn't empty and doesn't end with a space
            setText(prevText => prevText + (prevText.length > 0 && !prevText.endsWith(' ') ? ' ' : ''));
            recognitionRef.current.start();
            setIsListening(true);
        }
    };

    // Check for typing difficulty based on calculated stats
    const isStruggling = stats.wpm > 0 && stats.wpm < 20 && stats.errorRate > 0.05;
    const alertMessage = isStruggling 
        ? " Difficulty Detected: Low speed and high errors. Try using Speech-to-Text!" 
        : "";

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>
            
            <h1 style={{ fontSize: '24px', textAlign: 'center', marginBottom: '15px', color: '#333' }}>AI Typing Assistant</h1>
            
            {/* DIFFICULTY ALERT (Innovation Feature) */}
            {isStruggling && (
                <div style={{ padding: '10px', backgroundColor: '#fff3cd', color: '#856404', border: '1px solid #ffeeba', borderRadius: '5px', marginBottom: '15px', fontWeight: 'bold' }}>
                    {alertMessage}
                </div>
            )}

            <PredictionsBar 
                suggestions={suggestions} 
                onSelect={handleSuggestionClick} 
            />
            
            <textarea
                id="assignment-input" 
                ref={textareaRef}
                value={text}
                onChange={handleChange}
                onKeyDown={handleKeyDown} 
                onKeyUp={handleKeyUp}     
                placeholder="Start typing your digital assignment here..."
                rows="10"
                style={{ 
                    width: '100%', 
                    fontSize: '16px', 
                    padding: '15px', 
                    borderRadius: '8px', 
                    border: '2px solid #ddd', 
                    resize: 'vertical',
                    boxShadow: '0 4px 6px rgba(33, 53, 229, 0.93)'
                }}
            />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <button 
                    onClick={handleSpeechClick}
                    disabled={!SpeechRecognition || isListening}
                    style={{
                        padding: '10px 20px',
                        backgroundColor: isListening ? '#dc3545' : '#17a2b8', 
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        transition: 'background-color 0.2s',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
                    }}
                >
                    {isListening ? 'STOP Dictation' : 'Start Speech-to-Text'}
                </button>

                <p style={{ fontSize: '14px', color: '#666', margin: '0 10px' }}>
                    Status: {isListening ? '🎙️ Listening...' : (SpeechRecognition ? '🟢 Ready' : '🔴 ASR Not Supported')}
                </p>
            </div>
            
            
            <p style={{ marginTop: '20px', fontSize: '16px', color: '#333', borderTop: '1px solid #ddd', paddingTop: '10px', backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)' }}>
                Typing Progress:<br/>
                WPM: <strong style={{ color: '#007bff' }}>{stats.wpm.toFixed(0)}</strong> | 
                Error Rate: <strong style={{ color: stats.errorRate > 0.05 ? '#dc3545' : '#28a745' }}>{(stats.errorRate * 100).toFixed(1)}%</strong> | 
                Keystrokes Logged: {keyStrokeLog.length} (Batch ready for analysis)
            </p>
        </div>
    );
};

export default TypingBox;