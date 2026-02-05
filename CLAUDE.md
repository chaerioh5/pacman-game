# CLAUDE.md

이 파일은 Claude Code가 이 프로젝트에서 작업할 때 참고하는 규칙입니다.

## 프로젝트 개요

- **프로젝트**: Pacman Game
- **스택**: React + Vite + TypeScript + Tailwind CSS
- **패키지 매니저**: npm

## 배포

- **플랫폼**: Vercel
- **저장소**: https://github.com/chaerioh5/pacman-game
- **배포 방식**: GitHub 연동 (main 브랜치 푸시 시 자동 배포)

### 배포 규칙

1. 배포는 항상 **Vercel**을 사용한다
2. `main` 브랜치에 푸시하면 자동으로 프로덕션 배포된다
3. PR 생성 시 Preview 배포가 자동 생성된다
4. 배포 전 `npm run build`로 빌드 오류가 없는지 확인한다

### 빌드 설정

- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

## 개발 명령어

```bash
npm run dev      # 개발 서버 실행
npm run build    # 프로덕션 빌드
npm run preview  # 빌드 결과 미리보기
npm run lint     # ESLint 검사
```
