# Year Wrapped Video Generator

An AI-powered cinematic video generator that creates stunning "year wrapped" style videos using a two-stage agentic approach with Google's Veo model.

## 🎬 Overview

This system uses an innovative **two-stage agentic architecture** to transform simple user inputs into professional, cinematic recap videos:

1. **Stage 1: Achievement Extractor** - Parses messy user input and structures it into clear achievements with fun facts
2. **Stage 2: Storyboard Director** - Creates detailed cinematic storyboards with technical specifications
3. **Stage 3: Video Generation** - Generates each clip using Google Veo with precise prompting and adds narration voiceover
4. **Stage 4: Assembly** - Stitches clips into final video with synchronized audio

## ✨ Key Features

### Visual Style

- **9:16 Portrait Format** - Optimized for mobile and social media
- **No Humans** - Abstract, symbolic, metaphorical visuals only
- **Color Palette** - Warm gold base with vibrant magenta, cyan, and electric blue accents
- **Cinematic & Unrealistic** - Surreal, high-energy, emotive visuals
- **Premium Quality** - Real-world textures with refined, polished execution

### Technical Specifications

- ❌ No on-screen text, numbers, or typography
- ❌ No logos or watermarks
- ❌ No human figures, faces, or body parts
- ✅ High-energy dynamic camera movements
- ✅ Intense animations and smooth transitions
- ✅ AI-generated narrator voiceover (OpenAI TTS)
- ✅ Synchronized audio narrating achievements with context and fun facts

## 🚀 Installation

Install dependencies using Bun:

```bash
bun install
```

## 🔑 Setup

Set up your API keys:

```bash
export XAI_API_KEY="your-xai-key"
export OPENAI_API_KEY="your-openai-key"  # For TTS narration
export GOOGLE_GENERATIVE_AI_API_KEY="your-google-api-key"
```

## 📝 Usage

### Basic Usage

Run with default prompt:

```bash
bun run generate_wrapped.ts
```

### Custom Achievements

Provide your own achievements as command-line arguments:

```bash
bun run generate_wrapped.ts "I ran 1200km this year and improved my VO2 max by 15%"
```

```bash
bun run generate_wrapped.ts "This year I learned 3 new programming languages, built 12 projects, and contributed to 50 open source repositories"
```

### How It Works

#### Stage 1: Achievement Extraction

The system takes your raw input and structures it:

```json
{
  "achievements": [
    {
      "metric": "1200km run",
      "context": "conquered challenging terrain throughout the year",
      "funFact": "That's equivalent to running 28 marathons!",
      "emotionalTone": "triumphant"
    }
  ]
}
```

Saved to: `achievements.json`

#### Stage 2: Storyboard Direction

An AI storyboard director creates detailed scene breakdowns:

```json
{
  "overallTheme": "Unstoppable Endurance Journey",
  "colorMood": "Warm golden sunrise with electric energy bursts",
  "clips": [
    {
      "sceneTitle": "Distance Conquered",
      "emotionalBeat": "Triumphant momentum",
      "openingShot": "Camera swoops over abstract mountain peaks made of flowing gold liquid",
      "mainSequence": "Golden trails explode into electric blue energy bursts",
      "closingMoment": "Camera pulls back revealing vast cosmic scale",
      "coreMetaphor": "Rivers of liquid gold representing accumulated distance",
      "cameraMovement": "Dynamic drone-style flythrough with orbital movements",
      "lighting": "Warm gold backlight with magenta rim highlights",
      "pacing": "mixed-intensity",
      "textureNotes": "Liquid metal, glass particles, atmospheric glow",
      "veoPrompt": "Abstract mountain peaks made of flowing gold liquid...",
      "narratorContext": "You conquered 1200 kilometers - that's 28 marathons!"
    }
  ]
}
```

Saved to: `structured.json`

#### Stage 3: Video Generation

Each clip is generated using Google Veo with comprehensive prompts that include:

- Detailed visual direction from the storyboard
- Technical requirements (aspect ratio, forbidden elements)
- Color palette and lighting specifications
- Camera movement and pacing notes
- Texture and material details

Then, AI-generated narration is added:

- OpenAI TTS generates voiceover from achievement text (metric + context + fun fact)
- Audio is synchronized with the video using FFmpeg
- Each clip includes both visuals and narration

Generated clips saved to: `videos/clip_01.mp4`, `videos/clip_02.mp4`, etc.

#### Stage 4: Final Assembly

All clips are stitched together using FFmpeg:

Final output: `output/final_wrapped.mp4`

## 🎨 Customization

### Modify Visual Style

Edit the `storyboardDirectorPrompt` in `generate_wrapped.ts` to adjust:

- Color palette
- Visual metaphors
- Camera style
- Pacing preferences

### Change Clip Count

Modify `MAX_CLIP_COUNT` constant (default: 3):

```typescript
const MAX_CLIP_COUNT = 5; // Generate up to 5 clips
```

### Regenerate Stages

The script caches outputs at each stage to save time and API credits during testing:

**Delete everything and regenerate from scratch:**

```bash
rm achievements.json structured.json
rm -rf videos/
```

**Regenerate only the storyboard (keeps achievements):**

```bash
rm structured.json
rm -rf videos/
```

**Regenerate only the videos (keeps achievements and storyboard):**

```bash
rm -rf videos/
```

**Regenerate a specific clip:**

```bash
rm videos/clip_01_raw.mp4 videos/narration_01.mp3 videos/clip_01.mp4
```

The script intelligently skips:

- ✅ Achievement extraction if `achievements.json` exists
- ✅ Storyboard generation if `structured.json` exists
- ✅ Video generation if `clip_XX.mp4` exists
- ✅ Raw video generation if `clip_XX_raw.mp4` exists
- ✅ Narration generation if `narration_XX.mp3` exists

## 🏗️ Project Structure

```
xai-test/
├── generate_wrapped.ts       # Main application
├── achievements.json          # Cached achievements (Stage 1 output)
├── structured.json           # Cached storyboard (Stage 2 output)
├── videos/                   # Generated video clips and audio
│   ├── clip_01_raw.mp4      # Raw video without audio
│   ├── narration_01.mp3     # Generated narration audio
│   ├── clip_01.mp4          # Final clip with audio
│   ├── clip_02_raw.mp4
│   ├── narration_02.mp3
│   ├── clip_02.mp4
│   └── ...
└── output/
    └── final_wrapped.mp4     # Final assembled video with narration
```

## 🎯 Use Cases

- **Personal Year Recaps** - Running stats, fitness achievements, learning milestones
- **Business Highlights** - Company achievements, growth metrics, team celebrations
- **Creative Portfolios** - Project completions, skill acquisitions, creative output
- **Educational Content** - Learning journeys, course completions, knowledge milestones

## 🔧 Technical Details

### Models Used

- **GPT-4o** - For achievement extraction and storyboard direction
- **Google Veo 3.0 Fast** - For video generation
- **OpenAI TTS-1** - For narration voiceover (voice: onyx)

### Video Specifications

- **Format**: MP4 (H.264)
- **Aspect Ratio**: 9:16 (portrait)
- **Resolution**: Set by Veo (typically 1080x1920)
- **Duration**: ~8-10 seconds per clip

## 📚 Dependencies

- `ai` - AI SDK for structured generation
- `@ai-sdk/openai` - OpenAI integration
- `zod` - Schema validation
- `bun` - Runtime and package manager
- `ffmpeg` - Video processing (must be installed separately)

## 🛠️ Requirements

- Bun runtime
- FFmpeg installed on system
- OpenAI API key (for achievement extraction and storyboarding)
- Google Generative AI API key (for Veo video generation)

## 📄 License

This project was created using `bun init` in bun v1.3.0. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
