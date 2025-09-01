import React, { useState, useEffect } from 'react';
import { theme } from '../config/theme';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (apiKey: string) => void;
  currentKey?: string;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onSave, currentKey }) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (currentKey) {
      setApiKey(currentKey);
    }
  }, [currentKey]);

  const handleSave = () => {
    if (apiKey.trim()) {
      onSave(apiKey.trim());
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(19, 19, 19, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: theme.colors.background,
          borderRadius: '4px',
          border: `1px solid ${theme.colors.text}`,
          padding: '2rem',
          width: '100%',
          maxWidth: '500px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ 
          fontSize: '1.5rem', 
          fontWeight: 'bold',
          color: theme.colors.text,
          marginBottom: '1rem',
          marginTop: 0
        }}>
          Gemini API 키 설정
        </h2>
        
        <p style={{ 
          color: theme.colors.text,
          opacity: 0.6,
          fontSize: '0.875rem',
          marginBottom: '1.5rem'
        }}>
          Google AI Studio에서 Gemini API 키를 발급받아 입력해주세요.
          <br />
          <a 
            href="https://aistudio.google.com/app/apikey" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ color: theme.colors.accent, textDecoration: 'underline' }}
          >
            API 키 발급하기 →
          </a>
        </p>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ 
            display: 'block',
            marginBottom: '0.5rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            color: theme.colors.text
          }}>
            API 키
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              style={{
                width: '100%',
                padding: '0.75rem',
                paddingRight: '3rem',
                border: `1px solid ${theme.colors.text}`,
                borderRadius: '4px',
                fontSize: '0.875rem',
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'transparent',
                border: 'none',
                color: theme.colors.text,
                opacity: 0.5,
                cursor: 'pointer',
                padding: '0.25rem',
                fontSize: '1rem',
              }}
            >
              {showKey ? '숨김' : '표시'}
            </button>
          </div>
        </div>

        <div style={{ 
          display: 'flex', 
          gap: '0.75rem',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '0.75rem 1.5rem',
              border: `1px solid ${theme.colors.text}`,
              borderRadius: '4px',
              backgroundColor: 'transparent',
              color: theme.colors.text,
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            취소
          </button>
          <button
            onClick={handleSave}
            disabled={!apiKey.trim()}
            style={{
              padding: '0.75rem 1.5rem',
              border: 'none',
              borderRadius: '4px',
              backgroundColor: theme.colors.accent,
              color: theme.colors.background,
              fontWeight: '500',
              cursor: apiKey.trim() ? 'pointer' : 'not-allowed',
              opacity: apiKey.trim() ? 1 : 0.3,
            }}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
};
