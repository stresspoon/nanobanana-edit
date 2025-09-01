import React from 'react';
import { theme } from '../config/theme';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ManualModal: React.FC<ManualModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const styles = {
    overlay: {
      position: 'fixed' as const,
      inset: 0,
      backgroundColor: 'rgba(19, 19, 19, 0.9)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '1rem',
    },
    modal: {
      backgroundColor: theme.colors.background,
      borderRadius: '8px',
      border: `2px solid ${theme.colors.text}`,
      width: '100%',
      maxWidth: '900px',
      maxHeight: '85vh',
      display: 'flex',
      flexDirection: 'column' as const,
      position: 'relative' as const,
    },
    header: {
      padding: '2rem 2rem 1.5rem',
      borderBottom: `2px solid ${theme.colors.text}`,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    title: {
      fontSize: '2rem',
      fontWeight: 'bold',
      color: theme.colors.text,
      margin: 0,
    },
    closeButton: {
      width: '2.5rem',
      height: '2.5rem',
      borderRadius: '50%',
      backgroundColor: theme.colors.accent,
      color: theme.colors.background,
      border: 'none',
      fontSize: '1.5rem',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      padding: '2rem',
      overflowY: 'auto' as const,
      flex: 1,
      fontSize: '1.1rem',
      lineHeight: '1.8',
      color: theme.colors.text,
    },
    section: {
      marginBottom: '2.5rem',
    },
    sectionTitle: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      marginBottom: '1rem',
      color: theme.colors.accent,
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
    },
    step: {
      marginBottom: '1.5rem',
      paddingLeft: '1.5rem',
      position: 'relative' as const,
    },
    stepNumber: {
      position: 'absolute' as const,
      left: 0,
      top: '0.2rem',
      width: '1.2rem',
      height: '1.2rem',
      backgroundColor: theme.colors.accent,
      color: theme.colors.background,
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '0.8rem',
      fontWeight: 'bold',
    },
    tip: {
      backgroundColor: theme.colors.accent,
      color: theme.colors.background,
      padding: '1rem 1.5rem',
      borderRadius: '8px',
      marginTop: '1rem',
      marginBottom: '1rem',
    },
    highlight: {
      color: theme.colors.accent,
      fontWeight: 'bold',
    },
    button: {
      padding: '0.5rem 1rem',
      backgroundColor: theme.colors.text,
      color: theme.colors.background,
      border: 'none',
      borderRadius: '4px',
      fontSize: '0.9rem',
      marginRight: '0.5rem',
    },
    example: {
      backgroundColor: theme.colors.text,
      color: theme.colors.background,
      padding: '1rem',
      borderRadius: '4px',
      marginTop: '0.5rem',
      fontFamily: 'monospace',
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.title}>🎨 Banana Canvas 사용 가이드</h2>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>
        
        <div style={styles.content}>
          {/* 시작하기 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>🚀</span>
              <span>시작하기 (5분이면 충분해요!)</span>
            </h3>
            
            <div style={styles.step}>
              <span style={styles.stepNumber}>1</span>
              <div>
                <strong>API 키 발급받기</strong>
                <div style={{ marginTop: '0.5rem' }}>
                  Google AI Studio에서 무료로 API 키를 받으세요.
                </div>
                <div style={styles.example}>
                  👉 <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: theme.colors.background }}>
                    여기를 클릭하면 바로 갈 수 있어요
                  </a>
                </div>
              </div>
            </div>

            <div style={styles.step}>
              <span style={styles.stepNumber}>2</span>
              <div>
                <strong>API 키 입력하기</strong>
                <div style={{ marginTop: '0.5rem' }}>
                  화면 오른쪽 위 <span style={styles.button}>⚙️ API 키</span> 버튼을 눌러서 복사한 키를 붙여넣으세요.
                </div>
              </div>
            </div>

            <div style={styles.step}>
              <span style={styles.stepNumber}>3</span>
              <div>
                <strong>이미지 준비하기</strong>
                <div style={{ marginTop: '0.5rem' }}>
                  편집할 사진을 드래그해서 놓거나, 새로 만들 수도 있어요!
                </div>
              </div>
            </div>

            <div style={styles.tip}>
              💡 <strong>꿀팁!</strong> API 키는 한 번만 입력하면 계속 사용할 수 있어요.
            </div>
          </div>

          {/* 기본 기능 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>✏️</span>
              <span>이미지 편집하기</span>
            </h3>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>스타일 변환</strong> - 사진을 예술작품으로!
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                • <strong>피규어</strong>: 장난감처럼 만들기<br />
                • <strong>유화</strong>: 유명 화가 그림처럼<br />
                • <strong>픽셀 아트</strong>: 레트로 게임 스타일<br />
                • <strong>실사화</strong>: 만화를 실제 사진처럼<br />
                • 그 외 20가지 이상의 스타일!
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>처리 방식</strong> - 사진 품질 개선
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                • <strong>복원</strong>: 오래된 사진 깨끗하게<br />
                • <strong>컬러화</strong>: 흑백 사진에 색 입히기<br />
                • <strong>채색하기</strong>: 스케치에 색칠하기<br />
                • <strong>업스케일</strong>: 사진 크기와 화질 높이기
              </div>
            </div>

            <div style={styles.tip}>
              💡 여러 개를 동시에 선택할 수 있어요!
            </div>
          </div>

          {/* 빠른 작업 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>⚡</span>
              <span>빠른 작업 (클릭 한 번이면 끝!)</span>
            </h3>

            <div style={{ paddingLeft: '1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <span style={styles.button}>✂️ 배경 제거</span> - 인물만 깔끔하게 오려내기
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <span style={styles.button}>🎨 부분 삭제</span> - 원하지 않는 부분 지우기
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <span style={styles.button}>🆔 증명사진</span> - 여권/이력서용 사진 만들기
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <span style={styles.button}>🏠 평면도 3D</span> - 도면을 입체로 변환
              </div>
            </div>
          </div>

          {/* 특별 기능 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>✨</span>
              <span>특별한 기능들</span>
            </h3>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>📸 인생 앨범</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                현재 사진으로 아기부터 노년까지의 모습을 만들어요.<br />
                나이를 입력하면 자동으로 생성됩니다!
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>🔀 이미지 합성</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                여러 사진을 하나로 합쳐요.<br />
                예: 내 얼굴 + 슈퍼히어로 옷 = 나만의 히어로!
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>📚 스토리 생성</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                8컷의 연속 이미지로 이야기를 만들어요.<br />
                동화책이나 웹툰처럼!
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong style={styles.highlight}>🍳 레시피 생성</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                요리 과정을 단계별 사진과 설명으로 만들어요.
              </div>
            </div>
          </div>

          {/* 자주 묻는 질문 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>❓</span>
              <span>자주 묻는 질문</span>
            </h3>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong>Q: 무료인가요?</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                A: API 키만 있으면 무료로 사용할 수 있어요! (Google에서 매달 무료 사용량 제공)
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong>Q: 사진이 안 나와요!</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                A: API 키가 제대로 입력되었는지 확인해보세요. 오타가 있으면 작동하지 않아요.
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong>Q: 얼마나 기다려야 하나요?</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                A: 보통 10-30초 정도 걸려요. 복잡한 작업은 1분 정도 걸릴 수 있어요.
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <strong>Q: 결과물을 저장하려면?</strong>
              <div style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                A: 생성된 이미지를 클릭하면 크게 보이고, 우클릭해서 저장할 수 있어요.
              </div>
            </div>
          </div>

          {/* 프로 팁 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>🎯</span>
              <span>프로처럼 사용하기</span>
            </h3>

            <div style={styles.tip}>
              <strong>팁 1:</strong> "프롬프트 제안" 버튼을 누르면 AI가 더 좋은 설명을 만들어줘요!
            </div>

            <div style={styles.tip}>
              <strong>팁 2:</strong> 여러 스타일을 조합해보세요. 예: 픽셀 아트 + 네온사인 = 레트로 게임 느낌!
            </div>

            <div style={styles.tip}>
              <strong>팁 3:</strong> 업스케일은 2x로 시작하세요. 4x는 시간이 더 걸려요.
            </div>

            <div style={styles.tip}>
              <strong>팁 4:</strong> 만화 스타일에서 대사를 넣으면 진짜 만화처럼 만들어져요!
            </div>
          </div>

          {/* 문의 */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span>💬</span>
              <span>도움이 필요하신가요?</span>
            </h3>
            
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <p style={{ marginBottom: '1rem' }}>
                궁금한 점이 있으시면 언제든 문의해주세요!
              </p>
              <div style={styles.tip}>
                <strong>GitHub:</strong> github.com/stresspoon/nanobanana-edit
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};