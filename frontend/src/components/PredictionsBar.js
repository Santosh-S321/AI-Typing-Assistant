import React from 'react';

const PredictionsBar = ({ suggestions, onSelect }) => {
    if (!suggestions || suggestions.length === 0) {
        return null; // Don't show the bar if there are no suggestions
    }

    return (
        <div style={{ margin: '10px 0', border: '1px solid #ccc', padding: '5px', borderRadius: '5px', display: 'flex', gap: '10px', backgroundColor: '#f9f9f9' }}>
            <strong>Suggestions:</strong>
            {suggestions.map((word, index) => (
                <button
                    key={index}
                    onClick={() => onSelect(word)}
                    style={{ 
                        padding: '5px 10px', 
                        cursor: 'pointer', 
                        backgroundColor: '#007bff', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '3px' 
                    }}
                >
                    {word}
                </button>
            ))}
        </div>
    );
};

export default PredictionsBar;