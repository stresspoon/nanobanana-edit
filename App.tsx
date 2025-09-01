import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GeneratedPart, ImageData } from './types';
import { editImage, translateToEnglish, suggestCompositionPrompt, suggestPrimaryPrompt, suggestOriginalImagePrompt, generateImage, ImageCategory, generateStoryImages, generateRecipe, suggestStoryFromImage, suggestRecipeFromImage, getRecipeGenerationPrompt, generateTextAndImages } from './services/geminiService';
import { ImageUploader } from './components/ImageUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { ImageEditor } from './components/ImageEditor';
import { ComicIcon, YouTubeIcon, QuestionMarkCircleIcon } from './components/Icons';
import { ManualModal } from './components/ManualModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { apiKeyManager } from './services/apiKeyManager';
import { theme } from './config/theme';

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
    { name: '채색하기(스케치전용)', prompt: 'Colorize this sketch or line drawing with vibrant and fitting colors, bringing it to life as a full-color illustration.' },
    { name: '업스케일', prompt: 'UPSCALE_PLACEHOLDER' },
];

// Simplified button styles using only 3 colors
const styles = {
    button: {
        base: {
            padding: '0.75rem 1.5rem',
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
    },
    card: {
        padding: '1.5rem',
        border: `1px solid ${theme.colors.text}`,
        borderRadius: '4px',
        backgroundColor: theme.colors.background,
    }
};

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
                padding: '0.5rem 1rem',
                ...(isActive ? { backgroundColor: theme.colors.accent, color: theme.colors.background, border: 'none' } : {}),
                ...(disabled ? styles.button.disabled : {})
            }}
        >
            {children}
        </button>
    );
};

const App: React.FC = () => {
    const [hasApiKey, setHasApiKey] = useState(apiKeyManager.hasApiKey());
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
    const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
    const [synthesisImages, setSynthesisImages] = useState<{ id: number; image: ImageData }[]>([]);
    const [resultParts, setResultParts] = useState<GeneratedPart[] | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [compositionPrompt, setCompositionPrompt] = useState<string>('');
    const [selectedProcesses, setSelectedProcesses] = useState<string[]>([]);
    const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
    const [customPrompt, setCustomPrompt] = useState<string>('');
    const [modalImageSrc, setModalImageSrc] = useState<string | null>(null);
    const [originalAge, setOriginalAge] = useState<string>('');
    const [isSuggesting, setIsSuggesting] = useState<boolean>(false);
    const [isPrimarySuggesting, setIsPrimarySuggesting] = useState<boolean>(false);
    const [originalImagePrompt, setOriginalImagePrompt] = useState<string>('');
    const [isGeneratingOriginal, setIsGeneratingOriginal] = useState<boolean>(false);
    const [isOriginalSuggesting, setIsOriginalSuggesting] = useState<boolean>(false);
    const [editMode, setEditMode] = useState<'none' | 'inpaint'>('none');
    const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
    const [imageCategory, setImageCategory] = useState<ImageCategory>('default');
    const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '3:4'>('1:1');
    const [isManualOpen, setIsManualOpen] = useState(false);

    const synthesisFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!hasApiKey && !isApiKeyModalOpen) {
            setIsApiKeyModalOpen(true);
        }
    }, [hasApiKey, isApiKeyModalOpen]);

    const handleApiKeySave = (apiKey: string) => {
        apiKeyManager.setApiKey(apiKey);
        setHasApiKey(true);
        setIsApiKeyModalOpen(false);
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
    };

    const handleError = (e: unknown, defaultMessage: string) => {
        const message = e instanceof Error ? e.message : defaultMessage;
        setError(message);
        if (message.includes('API 키')) {
            setIsApiKeyModalOpen(true);
        }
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

    const handlePrimaryGenerate = async () => {
        if (!originalImage || (!selectedProcesses.length && !selectedStyle && !customPrompt.trim())) return;
        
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
            
            const result = await editImage(originalImage, finalPrompt, []);
            
            const errorText = result.length > 0 ? result[0].text : "";
            const hasError = errorText && (errorText.toLowerCase().includes('error') || errorText.includes('오류'));
            const imagePart = result.find(p => p.inlineData);
            
            if (hasError) {
                setError(result[0].text!);
                setResultParts(result);
            } else if (imagePart?.inlineData) {
                setResultParts([{ text: "편집이 완료되었습니다." }, { inlineData: imagePart.inlineData }]);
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

    return (
        <div style={{ 
            minHeight: '100vh', 
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
                <header style={{ 
                    textAlign: 'center', 
                    marginBottom: '3rem',
                    position: 'relative' 
                }}>
                    <h1 style={{ 
                        fontSize: '2.5rem', 
                        fontWeight: 'bold',
                        margin: 0,
                        marginBottom: '0.5rem' 
                    }}>
                        Banana Canvas
                    </h1>
                    <p style={{ margin: 0, opacity: 0.7 }}>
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
                                padding: '0.5rem 1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            ⚙️ API 키 설정
                        </button>
                        <button
                            onClick={() => setIsManualOpen(true)}
                            style={{
                                ...styles.button.base,
                                padding: '0.5rem 1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            <QuestionMarkCircleIcon className="w-5 h-5" />
                            사용 설명서
                        </button>
                    </div>
                </header>

                <main style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
                    gap: '2rem'
                }}>
                    {/* Left Column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <ImageUploader
                            title="원본 이미지"
                            onImageChange={handleOriginalImageChange}
                            isDisabled={isLoading || !hasApiKey}
                            value={originalImage}
                            onImageClick={setModalImageSrc}
                        />

                        {originalImage && (
                            <div style={styles.card}>
                                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem' }}>
                                    이미지 편집
                                </h3>
                                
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
                                                disabled={isLoading || !hasApiKey}
                                            >
                                                {p.name}
                                            </OptionButton>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        스타일 변환:
                                    </label>
                                    <select
                                        value={selectedStyle || ''}
                                        onChange={(e) => handleStyleSelect(e.target.value || null)}
                                        disabled={isLoading || !hasApiKey}
                                        style={styles.input}
                                    >
                                        <option value="">스타일을 선택하세요...</option>
                                        {stylePrompts.map(s => (
                                            <option key={s.name} value={s.prompt}>
                                                {s.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        추가 요청:
                                    </label>
                                    <textarea
                                        value={customPrompt}
                                        onChange={(e) => setCustomPrompt(e.target.value)}
                                        placeholder="AI에게 전달할 추가 요청사항..."
                                        style={{
                                            ...styles.input,
                                            minHeight: '80px',
                                            resize: 'vertical'
                                        }}
                                        disabled={isLoading || !hasApiKey}
                                    />
                                </div>

                                <button
                                    onClick={handlePrimaryGenerate}
                                    disabled={isLoading || !hasApiKey || (!selectedProcesses.length && !selectedStyle && !customPrompt.trim())}
                                    style={{
                                        ...styles.button.base,
                                        ...styles.button.primary,
                                        width: '100%',
                                        ...(isLoading || !hasApiKey || (!selectedProcesses.length && !selectedStyle && !customPrompt.trim()) ? styles.button.disabled : {})
                                    }}
                                >
                                    {isLoading ? '처리 중...' : '편집 실행'}
                                </button>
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

                {modalImageSrc && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 50,
                            padding: '1rem',
                        }}
                        onClick={() => setModalImageSrc(null)}
                    >
                        <img 
                            src={modalImageSrc} 
                            alt="확대 이미지"
                            style={{
                                maxWidth: '90vw',
                                maxHeight: '90vh',
                                objectFit: 'contain'
                            }}
                        />
                    </div>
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
            </div>
        </div>
    );
};

export default App;