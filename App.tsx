import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GeneratedPart, ImageData } from './types';
import { 
    editImage, translateToEnglish, suggestCompositionPrompt, suggestPrimaryPrompt, 
    suggestOriginalImagePrompt, generateImage, ImageCategory, generateStoryImages, 
    generateRecipe, suggestStoryFromImage, suggestRecipeFromImage, 
    getRecipeGenerationPrompt, generateTextAndImages 
} from './services/geminiService';
import { ImageUploader } from './components/ImageUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { ImageEditor } from './components/ImageEditor';
import { QuestionMarkCircleIcon } from './components/Icons';
import { ManualModal } from './components/ManualModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { apiKeyManager } from './services/apiKeyManager';
import { theme } from './config/theme';

// Style prompts - 21 different styles
const stylePrompts = [
    { name: '피규어', prompt: 'Recreate the entire scene as a photograph of a detailed plastic toy figure diorama.' },
    { name: '디오라마', prompt: 'Recreate the entire scene as a hyper-realistic, handcrafted diorama.' },
    { name: '미니어처', prompt: 'Recreate the entire scene as a miniature tilt-shift style photograph, making it look like a tiny model world.' },
    { name: '픽셀 아트', prompt: 'Convert the entire image into a detailed 16-bit pixel art style, preserving the composition.' },
    { name: '양모 인형', prompt: 'Recreate the entire scene and its subjects as if they were made from felted wool in a doll diorama.' },
    { name: '클레이메이션', prompt: 'Recreate the entire scene as a high-quality stop-motion claymation still.'},
    { name: '실사화', prompt: `[SYSTEM COMMAND: CINEMATIC REALISM TRANSFORMATION]
[TASK] You are a VFX artist tasked with converting a 2D illustration (webtoon, anime) into a photorealistic, live-action film scene.
[PRIMARY DIRECTIVE] Your absolute priority is to PRESERVE the original image's core elements while completely REPLACING the artistic style.
[RULES OF PRESERVATION - WHAT YOU MUST KEEP]
-   **Composition & Framing**: The layout of the scene must remain identical.
-   **Characters & Poses**: The subjects' positions, poses, and expressions must be perfectly replicated.
-   **Mood & Atmosphere**: The emotional tone of the original scene must be maintained.
[RULES OF TRANSFORMATION - WHAT YOU MUST CHANGE]
-   **ART STYLE (DESTROY & REPLACE)**: You MUST completely discard the original art style (line art, cell-shading, cartoon features). The output MUST NOT look like a drawing.
-   **RENDERING (REPLACE WITH REALISM)**: Re-render every element with photorealistic textures, complex real-world lighting, and natural physics. Characters must become lifelike humans, objects must become real-world objects. The final output must look like a high-resolution still frame from a professionally shot movie.
[FAILURE CONDITION] Any output that retains a "drawn" or "illustrated" look is a complete failure of the task.` },
    { name: '페이퍼 아트', prompt: 'Recreate the entire image as an intricate, multi-layered paper art craft scene.' },
    { name: '스티커', prompt: 'Create a die-cut sticker of the main subject from the image. The sticker should have a thick white vinyl border and a slight glossy effect. The art style should be simplified and cute (chibi if applicable). The background MUST be solid white.' },
    { name: '로고', prompt: 'Transform the primary subject of the image into a modern, minimalist vector logo. The design must be simple, clean, and iconic, suitable for branding. Use a limited color palette. The final logo must be centered on a solid white background.' },
    { name: '미니멀리스트', prompt: 'Recreate the entire image in an extreme minimalist art style. Use a very limited and muted color palette, simple geometric shapes, and a significant amount of negative space to represent the scene. Focus only on the most essential forms.' },
    { name: '스테인드글라스', prompt: 'Recreate the entire scene as a vibrant stained glass window with thick black lead lines.' },
    { name: '자수', prompt: 'Transform the entire image into a detailed embroidery piece, emphasizing the texture of the thread and fabric.' },
    { name: '청사진', prompt: 'Convert the entire scene into a classic blueprint-style technical drawing on blue paper with white lines.' },
    { name: '모자이크', prompt: 'Recreate the entire scene as a detailed mosaic made of small, colorful ceramic tiles.' },
    { name: '복셀 아트', prompt: 'Transform the entire image into a 3D voxel art style, as if built from colorful cubes.' },
    { name: '유화', prompt: 'Recreate the entire scene as a classical oil painting with rich textures and visible brushstrokes.' },
    { name: '연필 스케치', prompt: 'Convert the entire image into a detailed, hand-drawn pencil sketch on textured paper.' },
    { name: '네온사인', prompt: 'Transform the main subjects of the image into glowing neon signs against a dark brick wall background.' },
    { name: '한국수묵화', prompt: 'Recreate the entire scene in the style of traditional Korean ink wash painting (Sumukhwa), emphasizing minimalist composition and expressive brushstrokes on Hanji paper.' }
];

const processPrompts = [
    { name: '복원', prompt: 'Restore this image to high quality, fixing any scratches, noise or imperfections.' },
    { name: '컬러화', prompt: 'Colorize this black and white image with realistic and vibrant colors.' },
    { name: '채색하기', prompt: 'Colorize this sketch or line drawing with vibrant and fitting colors, bringing it to life as a full-color illustration.' },
    { name: '업스케일', prompt: 'UPSCALE_PLACEHOLDER' },
];

// Helper functions
const applyMaskToImage = (original: ImageData, mask: ImageData): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const originalImg = new Image();
        const maskImg = new Image();
        
        let loadedCount = 0;
        const onBothLoaded = () => {
            if (++loadedCount < 2) return;

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            const width = originalImg.naturalWidth;
            const height = originalImg.naturalHeight;
            canvas.width = width;
            canvas.height = height;

            ctx.drawImage(originalImg, 0, 0);
            const originalData = ctx.getImageData(0, 0, width, height);
            
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(maskImg, 0, 0, width, height);
            const maskData = ctx.getImageData(0, 0, width, height);

            const resultData = ctx.createImageData(width, height);

            for (let i = 0; i < originalData.data.length; i += 4) {
                const alpha = maskData.data[i]; 
                resultData.data[i] = originalData.data[i];
                resultData.data[i + 1] = originalData.data[i + 1];
                resultData.data[i + 2] = originalData.data[i + 2];
                resultData.data[i + 3] = alpha;
            }

            ctx.putImageData(resultData, 0, 0);
            
            const finalDataUrl = canvas.toDataURL('image/png');
            const finalBase64 = finalDataUrl.split(',')[1];
            
            resolve({
                mimeType: 'image/png',
                data: finalBase64,
            });
        };

        originalImg.onload = onBothLoaded;
        maskImg.onload = onBothLoaded;
        originalImg.onerror = () => reject(new Error('Failed to load original image for masking.'));
        maskImg.onerror = () => reject(new Error('Failed to load mask image for masking.'));

        originalImg.src = `data:${original.mimeType};base64,${original.data}`;
        maskImg.src = `data:${mask.mimeType};base64,${mask.data}`;
    });
};

const upscaleImageClientSide = (image: ImageData, factor: 2 | 4): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Could not get canvas context'));

            const newWidth = img.naturalWidth * factor;
            const newHeight = img.naturalHeight * factor;

            canvas.width = newWidth;
            canvas.height = newHeight;
            
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, newWidth, newHeight);

            const upscaledDataUrl = canvas.toDataURL('image/png');
            const upscaledBase64 = upscaledDataUrl.split(',')[1];

            resolve({
                mimeType: 'image/png',
                data: upscaledBase64,
            });
        };
        img.onerror = () => reject(new Error('Failed to load image for upscaling.'));
        img.src = `data:${image.mimeType};base64,${image.data}`;
    });
};

const isBackgroundEffectivelyEmpty = (image: ImageData): Promise<boolean> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const checkWidth = Math.min(img.naturalWidth, 100);
            const checkHeight = Math.min(img.naturalHeight, 100);
            canvas.width = checkWidth;
            canvas.height = checkHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) {
                return resolve(false);
            }

            ctx.drawImage(img, 0, 0, checkWidth, checkHeight);
            
            try {
                const imageData = ctx.getImageData(0, 0, checkWidth, checkHeight).data;
                
                for (let i = 3; i < imageData.length; i += 4) {
                    if (imageData[i] < 255) {
                        return resolve(true);
                    }
                }

                const firstPixelR = imageData[0];
                const firstPixelG = imageData[1];
                const firstPixelB = imageData[2];
                const tolerance = 5;

                for (let i = 4; i < imageData.length; i += 4) {
                    if (
                        Math.abs(imageData[i] - firstPixelR) > tolerance ||
                        Math.abs(imageData[i + 1] - firstPixelG) > tolerance ||
                        Math.abs(imageData[i + 2] - firstPixelB) > tolerance
                    ) {
                        return resolve(false);
                    }
                }
                
                return resolve(true);
            } catch (e) {
                console.error("Background check failed:", e);
                resolve(false);
            }
        };
        img.onerror = () => reject(new Error('Failed to load image for background check.'));
        img.src = `data:${image.mimeType};base64,${image.data}`;
    });
};

// Shared styles
const styles = {
    container: {
        minHeight: '100vh',
        backgroundColor: theme.colors.background,
        color: theme.colors.text,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    button: {
        base: {
            padding: '0.75rem 1.25rem',
            border: `1px solid ${theme.colors.text}`,
            borderRadius: '4px',
            backgroundColor: 'transparent',
            color: theme.colors.text,
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: '500',
            transition: 'all 0.2s',
        },
        primary: {
            backgroundColor: theme.colors.accent,
            color: theme.colors.background,
            border: 'none',
        },
        small: {
            padding: '0.5rem 1rem',
            fontSize: '0.8rem',
        },
        disabled: {
            opacity: 0.3,
            cursor: 'not-allowed',
        }
    },
    input: {
        padding: '0.75rem',
        border: `1px solid ${theme.colors.text}`,
        borderRadius: '4px',
        backgroundColor: theme.colors.background,
        color: theme.colors.text,
        fontSize: '0.875rem',
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box' as const,
    },
    card: {
        padding: '1.5rem',
        border: `1px solid ${theme.colors.text}`,
        borderRadius: '4px',
        backgroundColor: theme.colors.background,
        marginBottom: '1.5rem',
    },
    sectionTitle: {
        fontSize: '1.1rem',
        fontWeight: 'bold',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: `1px solid ${theme.colors.text}`,
    }
};

// Option Button Component
const OptionButton: React.FC<{
    isActive: boolean;
    onClick: () => void;
    disabled?: boolean;
    children: React.ReactNode;
}> = ({ isActive, onClick, disabled, children }) => {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            style={{
                ...styles.button.base,
                ...styles.button.small,
                ...(isActive ? { backgroundColor: theme.colors.accent, color: theme.colors.background, border: 'none' } : {}),
                ...(disabled ? styles.button.disabled : {})
            }}
        >
            {children}
        </button>
    );
};

// Modal for enlarged images
const ImageModal: React.FC<{ src: string; onClose: () => void }> = ({ src, onClose }) => {
    const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

    useEffect(() => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
            setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        };
    }, [src]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(19, 19, 19, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                padding: '2rem',
            }}
            onClick={onClose}
        >
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                <img 
                    src={src} 
                    alt="확대 이미지"
                    style={{
                        maxWidth: '90vw',
                        maxHeight: '90vh',
                        objectFit: 'contain',
                        borderRadius: '4px',
                    }}
                />
                {dimensions && (
                    <div style={{
                        position: 'absolute',
                        top: '1rem',
                        right: '1rem',
                        backgroundColor: theme.colors.text,
                        color: theme.colors.background,
                        padding: '0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        fontFamily: 'monospace',
                    }}>
                        {dimensions.width} × {dimensions.height}
                    </div>
                )}
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '-1rem',
                        right: '-1rem',
                        width: '2rem',
                        height: '2rem',
                        borderRadius: '50%',
                        backgroundColor: theme.colors.accent,
                        color: theme.colors.background,
                        border: 'none',
                        fontSize: '1.2rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    ×
                </button>
            </div>
        </div>
    );
};

// Comic Modal Component
type ComicStyle = 'noir' | 'webtoon' | 'american';
type ComicLanguage = 'ko' | 'en';
type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
type FullAspectRatio = 'original' | AspectRatio;

const ASPECT_RATIO_PROMPT_APPENDIX = (ratio: AspectRatio | FullAspectRatio): string => {
    if (ratio === 'original') return '';
    return `
[ABSOLUTE COMMAND: ASPECT RATIO & SCENE EXPANSION]
- Target Aspect Ratio: ${ratio}
- Your primary task is to generate the final image directly in this target aspect ratio.
- You are strictly forbidden from cropping the original image's main subject.
- To achieve the new aspect ratio, you MUST creatively expand the scene (outpainting).`;
};

const ComicModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (text: string, style: ComicStyle, language: ComicLanguage, ratio: AspectRatio) => void;
}> = ({ isOpen, onClose, onGenerate }) => {
    const [comicText, setComicText] = useState('');
    const [comicStyle, setComicStyle] = useState<ComicStyle>('noir');
    const [comicLanguage, setComicLanguage] = useState<ComicLanguage>('ko');
    const [comicAspectRatio, setComicAspectRatio] = useState<AspectRatio>('4:3');

    if (!isOpen) return null;

    const handleGenerate = () => {
        onGenerate(comicText, comicStyle, comicLanguage, comicAspectRatio);
        setComicText('');
        onClose();
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(19, 19, 19, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                padding: '1rem',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    backgroundColor: theme.colors.background,
                    border: `1px solid ${theme.colors.text}`,
                    borderRadius: '4px',
                    padding: '2rem',
                    width: '100%',
                    maxWidth: '500px',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>만화 패널 옵션</h3>
                
                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                        스타일:
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <OptionButton isActive={comicStyle === 'noir'} onClick={() => setComicStyle('noir')}>
                            느와르
                        </OptionButton>
                        <OptionButton isActive={comicStyle === 'webtoon'} onClick={() => setComicStyle('webtoon')}>
                            웹툰
                        </OptionButton>
                        <OptionButton isActive={comicStyle === 'american'} onClick={() => setComicStyle('american')}>
                            미국 코믹스
                        </OptionButton>
                    </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                        언어:
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <OptionButton isActive={comicLanguage === 'ko'} onClick={() => setComicLanguage('ko')}>
                            한국어
                        </OptionButton>
                        <OptionButton isActive={comicLanguage === 'en'} onClick={() => setComicLanguage('en')}>
                            영어
                        </OptionButton>
                    </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                        종횡비:
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {(['4:3', '1:1', '16:9'] as const).map(ratio => (
                            <OptionButton key={ratio} isActive={comicAspectRatio === ratio} onClick={() => setComicAspectRatio(ratio)}>
                                {ratio}
                            </OptionButton>
                        ))}
                    </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                        대사/캡션:
                    </label>
                    <textarea
                        value={comicText}
                        onChange={(e) => setComicText(e.target.value)}
                        placeholder="만화에 들어갈 대사나 캡션을 입력하세요..."
                        style={{
                            ...styles.input,
                            minHeight: '80px',
                            resize: 'vertical',
                        }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={styles.button.base}>
                        취소
                    </button>
                    <button onClick={handleGenerate} style={{ ...styles.button.base, ...styles.button.primary }}>
                        생성
                    </button>
                </div>
            </div>
        </div>
    );
};

// Floorplan Modal Component
const FloorplanModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (ratio: AspectRatio) => void;
}> = ({ isOpen, onClose, onGenerate }) => {
    const [floorplanAspectRatio, setFloorplanAspectRatio] = useState<AspectRatio>('4:3');

    if (!isOpen) return null;

    const handleGenerate = () => {
        onGenerate(floorplanAspectRatio);
        onClose();
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(19, 19, 19, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                padding: '1rem',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    backgroundColor: theme.colors.background,
                    border: `1px solid ${theme.colors.text}`,
                    borderRadius: '4px',
                    padding: '2rem',
                    width: '100%',
                    maxWidth: '400px',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>평면도 3D 변환 옵션</h3>
                
                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                        결과물 종횡비:
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {(['4:3', '16:9', '1:1'] as const).map(ratio => (
                            <OptionButton key={ratio} isActive={floorplanAspectRatio === ratio} onClick={() => setFloorplanAspectRatio(ratio)}>
                                {ratio}
                            </OptionButton>
                        ))}
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={styles.button.base}>
                        취소
                    </button>
                    <button onClick={handleGenerate} style={{ ...styles.button.base, ...styles.button.primary }}>
                        생성
                    </button>
                </div>
            </div>
        </div>
    );
};

// Story Modal Component
const StoryModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (prompt: string) => void;
    onSuggest: () => Promise<string>;
    originalImage: ImageData | null;
}> = ({ isOpen, onClose, onGenerate, onSuggest, originalImage }) => {
    const [storyPrompt, setStoryPrompt] = useState('');
    const [isSuggesting, setIsSuggesting] = useState(false);

    if (!isOpen) return null;

    const handleSuggest = async () => {
        if (!originalImage) return;
        setIsSuggesting(true);
        try {
            const suggestion = await onSuggest();
            setStoryPrompt(suggestion);
        } catch (e) {
            console.error('Error suggesting story:', e);
        } finally {
            setIsSuggesting(false);
        }
    };

    const handleGenerate = () => {
        if (storyPrompt.trim()) {
            onGenerate(storyPrompt);
            setStoryPrompt('');
            onClose();
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(19, 19, 19, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                padding: '1rem',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    backgroundColor: theme.colors.background,
                    border: `1px solid ${theme.colors.text}`,
                    borderRadius: '4px',
                    padding: '2rem',
                    width: '100%',
                    maxWidth: '600px',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>연속 스토리 이미지 생성</h3>
                <p style={{ fontSize: '0.875rem', opacity: 0.7, marginBottom: '1.5rem' }}>
                    8컷의 이미지로 이야기를 전달합니다. 텍스트 없이 이미지만으로 스토리를 표현합니다.
                </p>

                <div style={{ marginBottom: '1rem' }}>
                    <textarea
                        value={storyPrompt}
                        onChange={(e) => setStoryPrompt(e.target.value)}
                        placeholder="예: 우주를 여행하는 고양이의 모험 이야기..."
                        style={{
                            ...styles.input,
                            minHeight: '120px',
                            resize: 'vertical',
                        }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={styles.button.base}>
                        취소
                    </button>
                    {originalImage && (
                        <button 
                            onClick={handleSuggest} 
                            disabled={isSuggesting}
                            style={{
                                ...styles.button.base,
                                ...(isSuggesting ? styles.button.disabled : {})
                            }}
                        >
                            {isSuggesting ? '제안 중...' : '프롬프트 제안'}
                        </button>
                    )}
                    <button 
                        onClick={handleGenerate} 
                        disabled={!storyPrompt.trim()}
                        style={{ 
                            ...styles.button.base, 
                            ...styles.button.primary,
                            ...(storyPrompt.trim() ? {} : styles.button.disabled)
                        }}
                    >
                        스토리 생성
                    </button>
                </div>
            </div>
        </div>
    );
};

// Recipe Modal Component
const RecipeModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (prompt: string) => void;
    onSuggest: () => Promise<string>;
    originalImage: ImageData | null;
}> = ({ isOpen, onClose, onGenerate, onSuggest, originalImage }) => {
    const [recipePrompt, setRecipePrompt] = useState('');
    const [isSuggesting, setIsSuggesting] = useState(false);

    if (!isOpen) return null;

    const handleSuggest = async () => {
        if (!originalImage) return;
        setIsSuggesting(true);
        try {
            const dishName = await onSuggest();
            const fullPrompt = getRecipeGenerationPrompt(dishName);
            setRecipePrompt(fullPrompt);
        } catch (e) {
            console.error('Error suggesting recipe:', e);
        } finally {
            setIsSuggesting(false);
        }
    };

    const handleGenerate = () => {
        if (recipePrompt.trim()) {
            onGenerate(recipePrompt);
            setRecipePrompt('');
            onClose();
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(19, 19, 19, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                padding: '1rem',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    backgroundColor: theme.colors.background,
                    border: `1px solid ${theme.colors.text}`,
                    borderRadius: '4px',
                    padding: '2rem',
                    width: '100%',
                    maxWidth: '500px',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>이미지 레시피 생성</h3>
                <p style={{ fontSize: '0.875rem', opacity: 0.7, marginBottom: '1.5rem' }}>
                    요리 이름을 입력하면 단계별 설명과 이미지를 생성합니다.
                </p>

                <div style={{ marginBottom: '1rem' }}>
                    <textarea
                        value={recipePrompt}
                        onChange={(e) => setRecipePrompt(e.target.value)}
                        placeholder="예: 마카롱"
                        style={{
                            ...styles.input,
                            minHeight: '100px',
                            resize: 'vertical',
                        }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={styles.button.base}>
                        취소
                    </button>
                    {originalImage && (
                        <button 
                            onClick={handleSuggest} 
                            disabled={isSuggesting}
                            style={{
                                ...styles.button.base,
                                ...(isSuggesting ? styles.button.disabled : {})
                            }}
                        >
                            {isSuggesting ? '제안 중...' : '프롬프트 제안'}
                        </button>
                    )}
                    <button 
                        onClick={handleGenerate} 
                        disabled={!recipePrompt.trim()}
                        style={{ 
                            ...styles.button.base, 
                            ...styles.button.primary,
                            ...(recipePrompt.trim() ? {} : styles.button.disabled)
                        }}
                    >
                        레시피 생성
                    </button>
                </div>
            </div>
        </div>
    );
};

// Main App Component
const App: React.FC = () => {
    // API Key Management
    const [hasApiKey, setHasApiKey] = useState(apiKeyManager.hasApiKey());
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
    
    // Image States
    const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
    const [synthesisImages, setSynthesisImages] = useState<{ id: number; image: ImageData }[]>([]);
    const [resultParts, setResultParts] = useState<GeneratedPart[] | null>(null);
    
    // Loading and Error States
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    // Edit States
    const [selectedProcesses, setSelectedProcesses] = useState<string[]>([]);
    const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
    const [customPrompt, setCustomPrompt] = useState<string>('');
    const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
    
    // Synthesis States
    const [compositionPrompt, setCompositionPrompt] = useState<string>('');
    const [synthesisAspectRatio, setSynthesisAspectRatio] = useState<FullAspectRatio>('original');
    
    // Life Album States
    const [originalAge, setOriginalAge] = useState<string>('');
    const [lifeAlbumAspectRatio, setLifeAlbumAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('16:9');
    
    // Image Generation States
    const [originalImagePrompt, setOriginalImagePrompt] = useState<string>('');
    const [imageCategory, setImageCategory] = useState<ImageCategory>('default');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    
    // UI States
    const [modalImageSrc, setModalImageSrc] = useState<string | null>(null);
    const [editMode, setEditMode] = useState<'none' | 'inpaint'>('none');
    const [isManualOpen, setIsManualOpen] = useState(false);
    // View mode & module selection
    const [viewMode, setViewMode] = useState<'cards' | 'module'>('cards');
    const [activeModule, setActiveModule] = useState<'quick' | 'edit' | 'album' | 'synthesis' | 'special' | null>(null);
    // First page toggles: control which cards are shown
    const [showAlbumCard, setShowAlbumCard] = useState(true);
    const [showSynthesisCard, setShowSynthesisCard] = useState(true);
    const [showSpecialCard, setShowSpecialCard] = useState(true);
    
    // Modal States
    const [isComicModalOpen, setIsComicModalOpen] = useState(false);
    const [isFloorplanModalOpen, setIsFloorplanModalOpen] = useState(false);
    const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
    const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
    
    // Suggestion States
    const [isSuggesting, setIsSuggesting] = useState<boolean>(false);
    const [isPrimarySuggesting, setIsPrimarySuggesting] = useState<boolean>(false);
    const [isOriginalSuggesting, setIsOriginalSuggesting] = useState<boolean>(false);
    const [isGeneratingOriginal, setIsGeneratingOriginal] = useState<boolean>(false);
    
    // Refs
    const synthesisFileInputRef = useRef<HTMLInputElement>(null);

    // Check API Key on mount
    useEffect(() => {
        if (!hasApiKey && !isApiKeyModalOpen) {
            setIsApiKeyModalOpen(true);
        }
    }, [hasApiKey, isApiKeyModalOpen]);

    // Handlers
    const handleApiKeySave = (apiKey: string) => {
        apiKeyManager.setApiKey(apiKey);
        setHasApiKey(true);
        setIsApiKeyModalOpen(false);
    };

    const handleError = (e: unknown, defaultMessage: string) => {
        const message = e instanceof Error ? e.message : defaultMessage;
        setError(message);
        if (message.includes('API 키')) {
            setIsApiKeyModalOpen(true);
        }
    };

    const handleOriginalImageChange = (image: ImageData | null) => {
        setOriginalImage(image);
        setSynthesisImages([]);
        setResultParts(null);
        setError(null);
        setCompositionPrompt('');
        setSelectedProcesses([]);
        setSelectedStyle(null);
        setCustomPrompt('');
        setOriginalAge('');
        setEditMode('none');
        setSynthesisAspectRatio('original');
    };

    const handleProcessSelect = (prompt: string) => {
        setSelectedProcesses(prev =>
            prev.includes(prompt) ? prev.filter(p => p !== prompt) : [...prev, prompt]
        );
    };

    const handleStyleSelect = (prompt: string | null) => {
        setSelectedStyle(prompt);
    };

    const handleSynthesisImageChange = (newImageData: ImageData | null, id: number) => {
        if (newImageData === null) {
            setSynthesisImages(prev => prev.filter(item => item.id !== id));
        } else {
            setSynthesisImages(prev => prev.map(item =>
                item.id === id ? { ...item, image: newImageData } : item
            ));
        }
    };

    const handleAddSynthesisFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try {
                const reader = new FileReader();
                reader.onload = () => {
                    const dataUrl = reader.result as string;
                    const base64Data = dataUrl.split(',')[1];
                    const newImage: ImageData = { mimeType: file.type, data: base64Data };
                    const newEntry = { id: Date.now() + Math.random(), image: newImage };
                    setSynthesisImages(prev => [...prev, newEntry]);
                };
                reader.readAsDataURL(file);
            } catch (error) {
                handleError(error, "이미지 파일을 처리하는 중 오류가 발생했습니다.");
            }
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    // Primary Generate (Edit)
    const handlePrimaryGenerate = async () => {
        const hasTask = selectedProcesses.length > 0 || selectedStyle || customPrompt.trim();
        if (!originalImage || !hasTask) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const translatedCustomPrompt = customPrompt.trim() ? await translateToEnglish(customPrompt) : '';
            const otherProcesses = selectedProcesses.filter(p => p !== 'UPSCALE_PLACEHOLDER');
            const isUpscaleSelected = selectedProcesses.includes('UPSCALE_PLACEHOLDER');
            
            const finalPromptParts = [...otherProcesses, selectedStyle, translatedCustomPrompt];
            
            if (isUpscaleSelected) {
                const upscaleDetailPrompt = `Dramatically enhance the sharpness, resolution, and all fine details of this image.`;
                finalPromptParts.unshift(upscaleDetailPrompt);
            }
            
            let finalPrompt = finalPromptParts.filter(Boolean).join('. ');
            
            const isBackgroundEmpty = await isBackgroundEffectivelyEmpty(originalImage);
            if (isBackgroundEmpty && selectedStyle) {
                finalPrompt = `[SPECIAL INSTRUCTION] The original image has a transparent or solid-color background. You MUST create a new, complete background.\n\n${finalPrompt}`;
            }
            
            const result = await editImage(originalImage, finalPrompt, []);
            
            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));
            const imagePart = result.find(p => p.inlineData);
            
            if (hasError) {
                setError(result[0].text!);
                setResultParts(result);
            } else if (imagePart?.inlineData) {
                let finalImage = imagePart.inlineData;
                let finalMessage = "편집이 완료되었습니다.";
                
                if (isUpscaleSelected) {
                    finalImage = await upscaleImageClientSide(finalImage, upscaleFactor);
                    finalMessage = `업스케일링 (${upscaleFactor}x) 및 디테일 향상이 완료되었습니다.`;
                }
                
                setResultParts([{ text: finalMessage }, { inlineData: finalImage }]);
            } else {
                setError("AI가 이미지를 반환하지 못했습니다.");
                setResultParts(result);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during generation.');
        } finally {
            setIsLoading(false);
        }
    };

    // Life Album Generate
    const handleLifeAlbumGenerate = async () => {
        if (!originalImage || !originalAge.trim()) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const ageLabel = `${originalAge.trim()}세`;
            const lifeAlbumPrompt = `[최우선 임무]
당신의 절대적인 최우선 임무는 제공된 원본 이미지 속 **'바로 그 인물'**의 인생 앨범을 만드는 것입니다. 얼굴의 유사성을 유지하는 것이 다른 모든 예술적 요구사항보다 압도적으로 중요합니다.

[결과물 상세 지침]
- **전체 이미지 형식**: ${lifeAlbumAspectRatio} 비율의 스크랩북 스타일 콜라주.
- **포함될 사진들**:
  1. **현재 (${ageLabel})**: 원본 사진 속 인물은 그대로 유지하되, 배경만 완전히 새로운 멋진 풍경으로 교체한 사진.
  2. **인생의 다른 시점들**: 동일 인물의 유아기, 어린이, 고등학생, 대학생, 30대, 50대, 70대 시절의 모습.
- **가장 중요한 규칙**: 모든 연령대의 사진에 나타난 얼굴의 특징은 원본 인물과 명백하게 동일해야 합니다.
- **스타일 가이드**: 사진들을 불규칙하면서도 미학적으로 아름답게 배열하세요.`;
            
            const translatedPrompt = await translateToEnglish(lifeAlbumPrompt);
            const result = await editImage(originalImage, translatedPrompt, []);
            
            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));

            if (hasError) {
                setError(result[0].text!);
            } else {
                setResultParts(result);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during generation.');
        } finally {
            setIsLoading(false);
        }
    };

    // Synthesis Generate
    const handleSynthesisGenerate = async () => {
        if (!originalImage || synthesisImages.length === 0 || !compositionPrompt.trim()) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const synthesisImageData = synthesisImages.map(entry => entry.image);
            const translatedCompositionPrompt = await translateToEnglish(compositionPrompt);
            const isBackgroundEmpty = await isBackgroundEffectivelyEmpty(originalImage);

            let backgroundInstruction = '';
            if (isBackgroundEmpty) {
                backgroundInstruction = `4. **BACKGROUND GENERATION (MANDATORY)**: The BASE image has no background. You MUST create a new, photorealistic background.`;
            } else {
                backgroundInstruction = `4. **BACKGROUND INTEGRATION**: Seamlessly blend the synthesized subject with the existing background.`;
            }

            let enhancedPrompt = `[CORE MISSION: High-Fidelity Character Synthesis]

[ABSOLUTE RULE #1: FACIAL IDENTITY LOCK]
Your most critical mission is to perfectly preserve the facial identity of the person in the BASE image.

[TASK INSTRUCTIONS]
1. **ANALYZE INPUTS**: You have a BASE image (the primary subject) and one or more SOURCE images.
2. **EXECUTE USER GOAL**: The user's instruction is: "${translatedCompositionPrompt}".
3. **SYNTHESIZE**: Create a SINGLE new image by applying the user's goal to the BASE image.
${backgroundInstruction}
5. **OUTPUT**: Your response MUST be ONLY the single, final, synthesized image.`;

            enhancedPrompt += ASPECT_RATIO_PROMPT_APPENDIX(synthesisAspectRatio);

            const result = await editImage(originalImage, enhancedPrompt, synthesisImageData);

            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));
            const imagePart = result.find(p => p.inlineData);

            if (hasError) {
                setError(result[0].text!);
                setResultParts(result);
            } else if (imagePart?.inlineData) {
                let finalMessage = "합성이 완료되었습니다.";
                if (synthesisAspectRatio !== 'original') {
                    finalMessage = `합성 및 ${synthesisAspectRatio} 비율로 재구성이 완료되었습니다.`;
                }
                setResultParts([{ text: finalMessage }, { inlineData: imagePart.inlineData }]);
            } else {
                setResultParts(result.filter(part => !part.inlineData));
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during synthesis.');
        } finally {
            setIsLoading(false);
        }
    };

    // Quick Actions
    const handleRemoveBackground = async () => {
        if (!originalImage) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const prompt = `Your task is to create a high-quality alpha mask. The main subject of the image must be white, and the background must be black.`;
            const result = await editImage(originalImage, prompt, []);
            const maskPart = result.find(p => p.inlineData);

            if (maskPart?.inlineData) {
                const maskImageData = {
                    mimeType: maskPart.inlineData.mimeType,
                    data: maskPart.inlineData.data,
                };
                const finalImage = await applyMaskToImage(originalImage, maskImageData);
                setResultParts([{ text: "배경 제거가 완료되었습니다." }, { inlineData: finalImage }]);
            } else {
                const errorText = (result.length > 0 ? result[0].text : null) || "배경 제거에 실패했습니다.";
                setError(errorText);
                setResultParts([{ text: errorText }]);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during background removal.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleInpaint = async (mask: ImageData) => {
        if (!originalImage) return;

        setEditMode('none');
        setIsLoading(true);
        setError(null);
        setResultParts(null);
        
        try {
            const prompt = `You are an expert image inpainting model. Remove the content within the white masked area and intelligently fill it.`;
            const result = await editImage(originalImage, prompt, [mask]);
            const imagePart = result.find(p => p.inlineData);

            if (imagePart?.inlineData) {
                setResultParts([{ text: "부분 삭제가 완료되었습니다." }, { inlineData: imagePart.inlineData }]);
            } else {
                const errorText = (result.length > 0 ? result[0].text : null) || "부분 삭제에 실패했습니다.";
                setError(errorText);
                setResultParts([{ text: errorText }]);
            }
        } catch(e) {
            handleError(e, 'An unknown error occurred during inpainting.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleProofPhoto = async () => {
        if (!originalImage) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const prompt = `[TASK] Convert the provided photograph into a professional, Korean-style ID photo.
[STRICT INSTRUCTIONS]
1. **Identity Preservation**: The facial features MUST be identical to the original.
2. **Wardrobe Change**: The subject's clothing MUST be changed to a formal business suit.
3. **Background**: The background MUST be a solid, pure white color (#FFFFFF).
4. **Framing**: The final output image MUST be generated with a perfect 3:4 aspect ratio.`;
            
            const result = await editImage(originalImage, prompt, []);
            const imagePart = result.find(p => p.inlineData);

            if (imagePart?.inlineData) {
                setResultParts([{ text: "증명사진 변환이 완료되었습니다." }, { inlineData: imagePart.inlineData }]);
            } else {
                const errorText = (result.length > 0 ? result[0].text : null) || "증명사진 변환에 실패했습니다.";
                setError(errorText);
                setResultParts([{ text: errorText }]);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFloorplanGenerate = async (ratio: AspectRatio) => {
        if (!originalImage) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const prompt = `[MISSION] Convert the provided 2D floor plan into a photorealistic 3D model.
[VIEW SPECIFICATIONS]
1. **Perspective**: A 3D isometric view. DO NOT create a flat top-down image.
2. **Camera Angle**: A high-angle (bird's-eye view) tilted at approximately 45 degrees.
3. **Composition**: Use a 'cutaway' style where the front and side walls are removed.
4. **Style**: High-quality, photorealistic 3D render.
5. **Details**: Modern furniture, realistic textures, natural lighting.` + ASPECT_RATIO_PROMPT_APPENDIX(ratio);

            const result = await editImage(originalImage, prompt, []);
            const imagePart = result.find(p => p.inlineData);

            if (imagePart?.inlineData) {
                setResultParts([{ text: `평면도 3D 변환(${ratio})이 완료되었습니다.` }, { inlineData: imagePart.inlineData }]);
            } else {
                const errorText = (result.length > 0 ? result[0].text : null) || "평면도 3D 변환에 실패했습니다.";
                setError(errorText);
                setResultParts([{ text: errorText }]);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleComicPanelGenerate = async (text: string, style: ComicStyle, language: ComicLanguage, ratio: AspectRatio) => {
        if (!originalImage) return;

        setIsLoading(true);
        setError(null);
        setResultParts(null);

        try {
            const languageInstruction = language === 'ko'
                ? 'The following text is in Korean and must be rendered exactly as written.'
                : 'The following text is in English and must be rendered exactly as written.';
            
            let processedComicText = '';
            if (text.trim()) {
                processedComicText = language === 'en' ? await translateToEnglish(text) : text;
            }

            const stylePrompts: { [key in ComicStyle]: string } = {
                noir: `A single comic book panel in a gritty, noir art style, using high-contrast black and white ink. ${processedComicText ? `A caption box must contain: "${processedComicText}". ${languageInstruction}` : 'No text.'}`,
                webtoon: `A single panel in a clean, modern Korean webtoon style. ${processedComicText ? `A speech bubble must contain: "${processedComicText}". ${languageInstruction}` : 'No text.'}`,
                american: `A single panel in classic American superhero comic book style. ${processedComicText ? `A caption box must contain: "${processedComicText}". ${languageInstruction}` : 'No text.'}`
            };
            
            const prompt = stylePrompts[style] + ASPECT_RATIO_PROMPT_APPENDIX(ratio);
            const result = await editImage(originalImage, prompt, []);

            const imagePart = result.find(p => p.inlineData);
            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));

            if (hasError) {
                setError(result[0].text!);
                setResultParts(result);
            } else if (imagePart?.inlineData) {
                setResultParts([{ text: `만화 패널 생성(${ratio})이 완료되었습니다.` }, { inlineData: imagePart.inlineData }]);
            } else {
                setError("AI가 만화 패널 이미지를 반환하지 못했습니다.");
                setResultParts(result);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during comic panel generation.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleStoryGenerate = async (prompt: string) => {
        setIsLoading(true);
        setError(null);
        setResultParts(null);
        try {
            const result = await generateStoryImages(prompt);
            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));
            if (hasError) {
                setError(errorText!);
            } else {
                setResultParts(result);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during story generation.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRecipeGenerate = async (prompt: string) => {
        setIsLoading(true);
        setError(null);
        setResultParts(null);
        try {
            let result;
            if (prompt.startsWith('[SYSTEM COMMAND:')) {
                result = await generateTextAndImages(prompt);
            } else {
                result = await generateRecipe(prompt);
            }

            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));
            if (hasError) {
                setError(errorText!);
            } else {
                setResultParts(result);
            }
        } catch (e) {
            handleError(e, 'An unknown error occurred during recipe generation.');
        } finally {
            setIsLoading(false);
        }
    };

    // Suggestion Handlers
    const handleSuggestComposition = async () => {
        if (!originalImage || synthesisImages.length === 0) return;

        setIsSuggesting(true);
        setError(null);
        try {
            const synthesisImageData = synthesisImages.map(entry => entry.image);
            const isBackgroundEmpty = await isBackgroundEffectivelyEmpty(originalImage);
            const suggestion = await suggestCompositionPrompt(originalImage, synthesisImageData, isBackgroundEmpty, synthesisAspectRatio);
            setCompositionPrompt(suggestion);
        } catch (e) {
            handleError(e, 'An unknown error occurred during suggestion.');
        } finally {
            setIsSuggesting(false);
        }
    };

    const handleSuggestPrimaryPrompt = async () => {
        if (!originalImage) return;

        setIsPrimarySuggesting(true);
        setError(null);
        try {
            const processesInKorean = selectedProcesses
                .map(p => processPrompts.find(pp => pp.prompt === p)?.name)
                .filter(Boolean) as string[];

            const styleInKorean = stylePrompts.find(s => s.prompt === selectedStyle)?.name || null;
            const isBackgroundEmpty = await isBackgroundEffectivelyEmpty(originalImage);
            
            const suggestion = await suggestPrimaryPrompt(originalImage, processesInKorean, styleInKorean, customPrompt, isBackgroundEmpty, 'original');
            setCustomPrompt(suggestion);
            setSelectedStyle(null);
        } catch (e) {
            handleError(e, 'An unknown error occurred during suggestion.');
        } finally {
            setIsPrimarySuggesting(false);
        }
    };

    const handleSuggestOriginalPrompt = async () => {
        if (!originalImagePrompt.trim()) return;
        setIsOriginalSuggesting(true);
        setError(null);
        try {
            const suggestion = await suggestOriginalImagePrompt(originalImagePrompt, imageCategory);
            setOriginalImagePrompt(suggestion);
        } catch (e) {
            handleError(e, 'An unknown error occurred.');
        } finally {
            setIsOriginalSuggesting(false);
        }
    };

    const handleGenerateOriginalImage = async () => {
        if (!originalImagePrompt.trim()) return;
        setIsGeneratingOriginal(true);
        setIsLoading(true);
        setError(null);
        setResultParts(null);
        try {
            const newImage = await generateImage(originalImagePrompt, aspectRatio);
            handleOriginalImageChange(newImage);
            setResultParts([{
                text: "원본 이미지가 성공적으로 생성되었습니다."
            }]);
        } catch (e) {
            handleError(e, 'An unknown error occurred.');
        } finally {
            setIsGeneratingOriginal(false);
            setIsLoading(false);
        }
    };

    const handleSuggestStory = async (): Promise<string> => {
        if (!originalImage) throw new Error('No image');
        const suggestion = await suggestStoryFromImage(originalImage);
        return suggestion;
    };

    const handleSuggestRecipe = async (): Promise<string> => {
        if (!originalImage) throw new Error('No image');
        const suggestion = await suggestRecipeFromImage(originalImage);
        return suggestion;
    };

    // State calculations
    const isActionDisabled = isLoading || editMode !== 'none';
    const isPrimaryActionDisabled = isActionDisabled || !originalImage || (!selectedProcesses.length && !selectedStyle && !customPrompt.trim());
    const isLifeAlbumDisabled = isActionDisabled || !originalImage || !originalAge.trim();
    const isSynthesisDisabled = isActionDisabled || !originalImage || synthesisImages.length === 0 || !compositionPrompt.trim();
    const isQuickActionDisabled = isLoading || !originalImage;
    const upscalePromptPlaceholder = processPrompts.find(p => p.name === '업스케일')?.prompt;
    const isUpscaleSelected = upscalePromptPlaceholder ? selectedProcesses.includes(upscalePromptPlaceholder) : false;

    return (
        <div style={styles.container}>
            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '2rem' }}>
                {/* Header */}
                <header style={{ 
                    textAlign: 'center', 
                    marginBottom: '3rem',
                    position: 'relative' 
                }}>
                    <h1 style={{ 
                        fontSize: '3rem', 
                        fontWeight: 'bold',
                        margin: 0,
                        marginBottom: '0.5rem' 
                    }}>
                        AIXLIFE with Nanobanana
                    </h1>
                    <p style={{ margin: 0, opacity: 0.7, fontSize: '1.1rem' }}>
                        AI 이미지 생성 및 편집 도구
                    </p>
                    
                    <div style={{ 
                        position: 'absolute', 
                        top: 0, 
                        right: 0,
                        display: 'flex',
                        gap: '0.5rem'
                    }}>
                        <button
                            onClick={() => setIsApiKeyModalOpen(true)}
                            style={{
                                ...styles.button.base,
                                ...styles.button.small,
                            }}
                        >
                            API 키
                        </button>
                        <button
                            onClick={() => setIsManualOpen(true)}
                            style={{
                                ...styles.button.base,
                                ...styles.button.small,
                            }}
                        >
                            사용법
                        </button>
                    </div>
                </header>

                {/* First Page: Card selection and toggles */}
                {viewMode === 'cards' && (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1.5rem',
                    }}>
                        {/* Feature visibility toggles */}
                        <div style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.75rem',
                            justifyContent: 'center',
                        }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" checked={showAlbumCard} onChange={(e) => setShowAlbumCard(e.target.checked)} />
                                <span>인생 앨범 보이기</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" checked={showSynthesisCard} onChange={(e) => setShowSynthesisCard(e.target.checked)} />
                                <span>이미지 합성 보이기</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" checked={showSpecialCard} onChange={(e) => setShowSpecialCard(e.target.checked)} />
                                <span>스페셜 기능 보이기</span>
                            </label>
                        </div>

                        {/* Card grid */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                            gap: '1rem',
                        }}>
                            {/* Quick Actions Card */}
                            <div style={styles.card}>
                                <h3 style={styles.sectionTitle}>빠른 작업</h3>
                                <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '1rem' }}>배경 제거, 부분 삭제, 증명사진, 평면도 3D</p>
                                <button
                                    style={{ ...styles.button.base, ...styles.button.primary, width: '100%' }}
                                    onClick={() => { setActiveModule('quick'); setViewMode('module'); }}
                                >
                                    선택
                                </button>
                            </div>

                            {/* Image Edit Card */}
                            <div style={styles.card}>
                                <h3 style={styles.sectionTitle}>이미지 편집</h3>
                                <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '1rem' }}>스타일 변환, 복원, 업스케일 등</p>
                                <button
                                    style={{ ...styles.button.base, ...styles.button.primary, width: '100%' }}
                                    onClick={() => { setActiveModule('edit'); setViewMode('module'); }}
                                >
                                    선택
                                </button>
                            </div>

                            {/* Life Album Card */}
                            {showAlbumCard && (
                                <div style={styles.card}>
                                    <h3 style={styles.sectionTitle}>인생 앨범 제작</h3>
                                    <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '1rem' }}>한 사람의 다양한 나이대 이미지</p>
                                    <button
                                        style={{ ...styles.button.base, ...styles.button.primary, width: '100%' }}
                                        onClick={() => { setActiveModule('album'); setViewMode('module'); }}
                                    >
                                        선택
                                    </button>
                                </div>
                            )}

                            {/* Synthesis Card */}
                            {showSynthesisCard && (
                                <div style={styles.card}>
                                    <h3 style={styles.sectionTitle}>이미지 합성</h3>
                                    <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '1rem' }}>여러 이미지를 하나로 합성</p>
                                    <button
                                        style={{ ...styles.button.base, ...styles.button.primary, width: '100%' }}
                                        onClick={() => { setActiveModule('synthesis'); setViewMode('module'); }}
                                    >
                                        선택
                                    </button>
                                </div>
                            )}

                            {/* Special Card */}
                            {showSpecialCard && (
                                <div style={styles.card}>
                                    <h3 style={styles.sectionTitle}>스페셜 기능</h3>
                                    <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '1rem' }}>스토리, 레시피 등 확장 기능</p>
                                    <button
                                        style={{ ...styles.button.base, ...styles.button.primary, width: '100%' }}
                                        onClick={() => { setActiveModule('special'); setViewMode('module'); }}
                                    >
                                        선택
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Module View: enlarged center edit UI and results */}
                {viewMode === 'module' && (
                <main style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '320px 1.6fr 2fr',
                    gap: '2rem'
                }}>
                    {/* Back to cards */}
                    <div style={{ gridColumn: '1 / -1', marginTop: '-1rem', marginBottom: '-1rem' }}>
                        <button
                            onClick={() => { setViewMode('cards'); setActiveModule(null); }}
                            style={{ ...styles.button.base, ...styles.button.small }}
                        >
                            ← 전체 메뉴
                        </button>
                    </div>
                    {/* Left Column - Input & Quick Actions */}
                    <div>
                        {editMode === 'inpaint' && originalImage ? (
                            <div>
                                <ImageUploader 
                                    title="원본 이미지" 
                                    onImageChange={() => {}} 
                                    isDisabled={true} 
                                    value={originalImage}
                                />
                                <ImageEditor
                                    image={originalImage}
                                    onApply={handleInpaint}
                                    onCancel={() => setEditMode('none')}
                                    isDisabled={isLoading}
                                />
                            </div>
                        ) : (
                            <>
                                {/* Original Image Uploader */}
                                <ImageUploader
                                    title="원본 이미지"
                                    onImageChange={handleOriginalImageChange}
                                    isDisabled={isActionDisabled || !hasApiKey}
                                    value={originalImage}
                                    onImageClick={setModalImageSrc}
                                />
                            </>
                        )}
                    </div>

                    {/* Middle Column - Edit & Special Features */}
                    <div>
                        {/* Image Generation Section - now centered and larger */}
                        {activeModule === 'edit' && !originalImage && (
                            <div style={styles.card}>
                                <h2 style={styles.sectionTitle}>이미지 생성</h2>
                                <div style={{ marginBottom: '1rem' }}>
                                    <textarea
                                        value={originalImagePrompt}
                                        onChange={(e) => setOriginalImagePrompt(e.target.value)}
                                        placeholder="생성할 이미지를 설명해주세요..."
                                        style={{
                                            ...styles.input,
                                            minHeight: '140px',
                                            resize: 'vertical',
                                        }}
                                        disabled={isActionDisabled || !hasApiKey}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        카테고리:
                                    </label>
                                    <select
                                        value={imageCategory}
                                        onChange={(e) => setImageCategory(e.target.value as ImageCategory)}
                                        disabled={isActionDisabled || !hasApiKey}
                                        style={styles.input}
                                    >
                                        <option value="default">기본</option>
                                        <option value="realistic">사실적인 사진</option>
                                        <option value="food">음식 사진</option>
                                        <option value="architecture">건축 사진</option>
                                        <option value="fantasy">판타지 아트</option>
                                        <option value="watercolor">수채화</option>
                                        <option value="3d">3D 렌더</option>
                                        <option value="vector">벡터 일러스트</option>
                                        <option value="sticker">스티커</option>
                                        <option value="logo">로고</option>
                                        <option value="minimalist">미니멀리스트</option>
                                    </select>
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        종횡비:
                                    </label>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        {(['1:1', '16:9', '9:16', '4:3', '3:4'] as const).map(ratio => (
                                            <OptionButton
                                                key={ratio}
                                                isActive={aspectRatio === ratio}
                                                onClick={() => setAspectRatio(ratio)}
                                                disabled={isActionDisabled || !hasApiKey}
                                            >
                                                {ratio}
                                            </OptionButton>
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    <button
                                        onClick={handleSuggestOriginalPrompt}
                                        disabled={isActionDisabled || isOriginalSuggesting || !originalImagePrompt.trim() || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            flex: 1,
                                            ...(isActionDisabled || isOriginalSuggesting || !originalImagePrompt.trim() || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        {isOriginalSuggesting ? '제안 중...' : '프롬프트 개선'}
                                    </button>
                                    <button
                                        onClick={handleGenerateOriginalImage}
                                        disabled={isActionDisabled || isGeneratingOriginal || !originalImagePrompt.trim() || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.primary,
                                            flex: 1,
                                            ...(isActionDisabled || isGeneratingOriginal || !originalImagePrompt.trim() || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        {isGeneratingOriginal ? '생성 중...' : '이미지 생성'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Image Edit Section */}
                        {activeModule === 'edit' && originalImage && (
                            <div style={styles.card}>
                                <h2 style={styles.sectionTitle}>이미지 편집</h2>
                                
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        처리 방식:
                                    </label>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        {processPrompts.map(p => (
                                            <OptionButton
                                                key={p.name}
                                                isActive={selectedProcesses.includes(p.prompt)}
                                                onClick={() => handleProcessSelect(p.prompt)}
                                                disabled={isActionDisabled || !hasApiKey}
                                            >
                                                {p.name}
                                            </OptionButton>
                                        ))}
                                    </div>
                                    {isUpscaleSelected && (
                                        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.875rem' }}>배율:</span>
                                            <OptionButton isActive={upscaleFactor === 2} onClick={() => setUpscaleFactor(2)}>
                                                2x
                                            </OptionButton>
                                            <OptionButton isActive={upscaleFactor === 4} onClick={() => setUpscaleFactor(4)}>
                                                4x
                                            </OptionButton>
                                        </div>
                                    )}
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        스타일 변환:
                                    </label>
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                        <select
                                            value={selectedStyle || ''}
                                            onChange={(e) => handleStyleSelect(e.target.value || null)}
                                            disabled={isActionDisabled || !hasApiKey}
                                            style={{ ...styles.input, flex: 1 }}
                                        >
                                            <option value="">스타일을 선택하세요...</option>
                                            {stylePrompts.map(s => (
                                                <option key={s.name} value={s.prompt}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => setIsComicModalOpen(true)}
                                            disabled={isActionDisabled || !hasApiKey}
                                            style={{
                                                ...styles.button.base,
                                                ...styles.button.small,
                                                ...(isActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                            }}
                                        >
                                            만화 패널 생성
                                        </button>
                                    </div>
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        추가 요청:
                                    </label>
                                    <textarea
                                        value={customPrompt}
                                        onChange={(e) => setCustomPrompt(e.target.value)}
                                        placeholder="AI에게 추가로 요청할 내용..."
                                        style={{
                                            ...styles.input,
                                            minHeight: '80px',
                                            resize: 'vertical',
                                        }}
                                        disabled={isActionDisabled || !hasApiKey}
                                    />
                                </div>

                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    <button
                                        onClick={handleSuggestPrimaryPrompt}
                                        disabled={isActionDisabled || isPrimarySuggesting || !originalImage || (!selectedStyle && !selectedProcesses.length && !customPrompt.trim()) || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            flex: 1,
                                            ...(isActionDisabled || isPrimarySuggesting || !originalImage || (!selectedStyle && !selectedProcesses.length && !customPrompt.trim()) || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        {isPrimarySuggesting ? '제안 중...' : '프롬프트 제안'}
                                    </button>
                                    <button
                                        onClick={handlePrimaryGenerate}
                                        disabled={isPrimaryActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.primary,
                                            flex: 1,
                                            ...(isPrimaryActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        편집 실행
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Life Album Section */}
                        {activeModule === 'album' && originalImage && (
                            <div style={styles.card}>
                                <h2 style={styles.sectionTitle}>인생 앨범 제작</h2>
                                <div style={{ marginBottom: '1rem' }}>
                                    <input
                                        type="number"
                                        value={originalAge}
                                        onChange={(e) => setOriginalAge(e.target.value)}
                                        placeholder="현재 나이 (예: 25)"
                                        style={styles.input}
                                        disabled={isActionDisabled || !hasApiKey}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        앨범 비율:
                                    </label>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        {(['16:9', '9:16', '1:1'] as const).map(ratio => (
                                            <OptionButton 
                                                key={ratio} 
                                                isActive={lifeAlbumAspectRatio === ratio} 
                                                onClick={() => setLifeAlbumAspectRatio(ratio)}
                                                disabled={isActionDisabled || !hasApiKey}
                                            >
                                                {ratio}
                                            </OptionButton>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    onClick={handleLifeAlbumGenerate}
                                    disabled={isLifeAlbumDisabled || !hasApiKey}
                                    style={{
                                        ...styles.button.base,
                                        ...styles.button.primary,
                                        width: '100%',
                                        ...(isLifeAlbumDisabled || !hasApiKey ? styles.button.disabled : {})
                                    }}
                                >
                                    앨범 제작
                                </button>
                            </div>
                        )}

                        {/* Image Synthesis Section */}
                        {activeModule === 'synthesis' && originalImage && (
                            <div style={styles.card}>
                                <h2 style={styles.sectionTitle}>이미지 합성</h2>
                                <div style={{ marginBottom: '1rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                                        {synthesisImages.map((entry, index) => (
                                            <ImageUploader
                                                key={entry.id}
                                                title={`합성 소스 #${index + 1}`}
                                                onImageChange={(newImg) => handleSynthesisImageChange(newImg, entry.id)}
                                                isDisabled={isActionDisabled || !hasApiKey}
                                                value={entry.image}
                                                onImageClick={setModalImageSrc}
                                            />
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => synthesisFileInputRef.current?.click()}
                                        disabled={isActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            width: '100%',
                                            marginTop: '0.75rem',
                                            borderStyle: 'dashed',
                                            ...(isActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        + 소스 추가
                                    </button>
                                    <input
                                        type="file"
                                        ref={synthesisFileInputRef}
                                        onChange={handleAddSynthesisFile}
                                        style={{ display: 'none' }}
                                        accept="image/*"
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <textarea
                                        value={compositionPrompt}
                                        onChange={(e) => setCompositionPrompt(e.target.value)}
                                        placeholder="합성 방식을 설명하세요..."
                                        style={{
                                            ...styles.input,
                                            minHeight: '80px',
                                            resize: 'vertical',
                                        }}
                                        disabled={isActionDisabled || !hasApiKey}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        결과물 종횡비:
                                    </label>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        {(['original', '1:1', '16:9', '9:16', '4:3', '3:4'] as const).map(ratio => (
                                            <OptionButton
                                                key={ratio}
                                                isActive={synthesisAspectRatio === ratio}
                                                onClick={() => setSynthesisAspectRatio(ratio)}
                                                disabled={isActionDisabled || !hasApiKey}
                                            >
                                                {ratio === 'original' ? '원본' : ratio}
                                            </OptionButton>
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    <button
                                        onClick={handleSuggestComposition}
                                        disabled={isActionDisabled || isSuggesting || !originalImage || synthesisImages.length === 0 || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            flex: 1,
                                            ...(isActionDisabled || isSuggesting || !originalImage || synthesisImages.length === 0 || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        {isSuggesting ? '제안 중...' : '프롬프트 제안'}
                                    </button>
                                    <button
                                        onClick={handleSynthesisGenerate}
                                        disabled={isSynthesisDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.primary,
                                            flex: 1,
                                            ...(isSynthesisDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        합성 실행
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Quick Actions */}
                        {activeModule === 'quick' && originalImage && (
                            <div style={styles.card}>
                                <h3 style={styles.sectionTitle}>빠른 작업</h3>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                                    <button 
                                        onClick={handleRemoveBackground} 
                                        disabled={isQuickActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.small,
                                            ...(isQuickActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        배경 제거
                                    </button>
                                    <button 
                                        onClick={() => setEditMode('inpaint')} 
                                        disabled={isQuickActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.small,
                                            ...(isQuickActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        부분 삭제
                                    </button>
                                    <button 
                                        onClick={handleProofPhoto} 
                                        disabled={isQuickActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.small,
                                            ...(isQuickActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        증명사진
                                    </button>
                                    <button 
                                        onClick={() => setIsFloorplanModalOpen(true)} 
                                        disabled={isQuickActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.small,
                                            ...(isQuickActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        평면도 3D
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Special Features */}
                        {activeModule === 'special' && (
                            <div style={styles.card}>
                                <h2 style={styles.sectionTitle}>스페셜 기능</h2>
                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    <button
                                        onClick={() => setIsStoryModalOpen(true)}
                                        disabled={isActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.primary,
                                            flex: 1,
                                            ...(isActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        스토리
                                    </button>
                                    <button
                                        onClick={() => setIsRecipeModalOpen(true)}
                                        disabled={isActionDisabled || !hasApiKey}
                                        style={{
                                            ...styles.button.base,
                                            ...styles.button.primary,
                                            flex: 1,
                                            ...(isActionDisabled || !hasApiKey ? styles.button.disabled : {})
                                        }}
                                    >
                                        레시피
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Column - Results */}
                    <div>
                        <ResultDisplay
                            isLoading={isLoading}
                            error={error}
                            parts={resultParts}
                            onImageClick={setModalImageSrc}
                        />
                    </div>
                </main>
                )}

                {/* Modals */}
                {modalImageSrc && (
                    <ImageModal 
                        src={modalImageSrc} 
                        onClose={() => setModalImageSrc(null)} 
                    />
                )}

                <ApiKeyModal
                    isOpen={isApiKeyModalOpen}
                    onClose={() => setIsApiKeyModalOpen(false)}
                    onSave={handleApiKeySave}
                    currentKey={apiKeyManager.getApiKey() || undefined}
                />

                {isManualOpen && (
                    <ManualModal 
                        isOpen={isManualOpen} 
                        onClose={() => setIsManualOpen(false)} 
                    />
                )}

                <ComicModal
                    isOpen={isComicModalOpen}
                    onClose={() => setIsComicModalOpen(false)}
                    onGenerate={handleComicPanelGenerate}
                />

                <FloorplanModal
                    isOpen={isFloorplanModalOpen}
                    onClose={() => setIsFloorplanModalOpen(false)}
                    onGenerate={handleFloorplanGenerate}
                />

                <StoryModal
                    isOpen={isStoryModalOpen}
                    onClose={() => setIsStoryModalOpen(false)}
                    onGenerate={handleStoryGenerate}
                    onSuggest={handleSuggestStory}
                    originalImage={originalImage}
                />

                <RecipeModal
                    isOpen={isRecipeModalOpen}
                    onClose={() => setIsRecipeModalOpen(false)}
                    onGenerate={handleRecipeGenerate}
                    onSuggest={handleSuggestRecipe}
                    originalImage={originalImage}
                />
            </div>
        </div>
    );
};

export default App;
