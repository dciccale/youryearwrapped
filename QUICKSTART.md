# Quick Start Guide

Get your Year Wrapped video in 5 minutes!

## Prerequisites

1. **Bun installed** ([bun.sh](https://bun.sh))
2. **FFmpeg installed** (`brew install ffmpeg` on macOS)
3. **API Keys**:
   - OpenAI API key (for GPT-4o)
   - Google Generative AI API key (for Veo)

## Setup (One-time)

```bash
# 1. Install dependencies
bun install

# 2. Set environment variables
export OPENAI_API_KEY="your-openai-key"
export GOOGLE_GENERATIVE_AI_API_KEY="your-google-key"

# Add to your ~/.zshrc or ~/.bashrc to make permanent:
echo 'export OPENAI_API_KEY="your-openai-key"' >> ~/.zshrc
echo 'export GOOGLE_GENERATIVE_AI_API_KEY="your-google-key"' >> ~/.zshrc
```

## Usage

### Option 1: Default Example

```bash
bun run generate_wrapped.ts
```

Uses default running achievement example.

### Option 2: Your Own Achievements

```bash
bun run generate_wrapped.ts "YOUR ACHIEVEMENTS HERE"
```

**Examples**:

#### Fitness

```bash
bun run generate_wrapped.ts "This year I ran 1200km, improved my VO2 max by 15%, and completed 5 marathons"
```

#### Learning

```bash
bun run generate_wrapped.ts "I learned Python, built 12 projects, and contributed to 30 open source repositories"
```

#### Business

```bash
bun run generate_wrapped.ts "Grew revenue by 300%, launched 2 new products, and expanded to 15 countries"
```

#### Creative

```bash
bun run generate_wrapped.ts "Published 50 blog posts, gained 10,000 followers, and launched a podcast with 25 episodes"
```

## What Happens Next

### Stage 1: Achievement Extraction (~10 seconds)

```
🎯 Stage 1: Extracting achievements from user input...
✅ Achievements extracted and saved to achievements.json
   Found 3 achievements:
   1. 1200 kilometers run
      → That's equivalent to running 28.5 marathons!
   2. 15% VO2 max improvement
      → Your heart pumps oxygen 15% more efficiently!
```

Output: `achievements.json`

### Stage 2: Storyboard Creation (~20 seconds)

```
🎬 Stage 2: Creating cinematic storyboard from achievements...
✅ Storyboard created and saved to structured.json
   Theme: Unstoppable Journey of Transformation
   Color Mood: Radiant gold with electric energy bursts
   Scenes: 3
```

Output: `structured.json`

### Stage 3: Video Generation (~2-5 minutes per clip)

```
🎥 GENERATING VIDEO CLIPS WITH VEO

📹 Clip 1: Distance Conquered
   Emotional Beat: Triumphant momentum
   Metaphor: Rivers of liquid gold

  Veo job started for clip 1...
  Veo progress clip 1: in progress...
  Veo job completed for clip 1, downloading...
  Clip 1 saved to videos/clip_01.mp4
```

Output: `videos/clip_01.mp4`, `videos/clip_02.mp4`, etc.

### Stage 4: Final Assembly (~5 seconds)

```
🎞️  STITCHING FINAL VIDEO
✨ COMPLETE! Final video created:
   /path/to/output/final_wrapped.mp4
```

Output: `output/final_wrapped.mp4`

## Expected Duration

- **Achievement Extraction**: 10-15 seconds
- **Storyboard Creation**: 15-30 seconds
- **Video Generation**: 2-5 minutes per clip
- **Final Assembly**: 5-10 seconds

**Total**: ~8-15 minutes for 3 clips

## Output Files

```
xai-test/
├── achievements.json          # Stage 1 output (cached)
├── structured.json           # Stage 2 output (cached)
├── videos/
│   ├── clip_01.mp4          # Individual clips
│   ├── clip_02.mp4
│   └── clip_03.mp4
└── output/
    └── final_wrapped.mp4     # FINAL VIDEO HERE! 🎉
```

## Regenerate From Scratch

If you want to start over:

```bash
# Delete cached files
rm achievements.json structured.json

# Remove old videos
rm -rf videos/*.mp4 output/*.mp4

# Run again
bun run generate_wrapped.ts "YOUR NEW ACHIEVEMENTS"
```

## Regenerate Only Storyboard

Keep achievements but try different visual interpretations:

```bash
# Keep achievements.json, delete only storyboard
rm structured.json

# Run again - will reuse achievements
bun run generate_wrapped.ts
```

## Troubleshooting

### Error: Missing API Key

```
Missing XAI_API_KEY environment variable
```

**Solution**: Set OPENAI_API_KEY (despite variable name):

```bash
export OPENAI_API_KEY="your-key"
```

### Error: FFmpeg not found

```
Error: spawn ffmpeg ENOENT
```

**Solution**: Install FFmpeg:

```bash
brew install ffmpeg  # macOS
apt install ffmpeg   # Linux
```

### Error: Video generation fails

**Solution**: Check Google API key and quota:

```bash
echo $GOOGLE_GENERATIVE_AI_API_KEY
```

### Videos contain humans/text

**Solution**: Regenerate storyboard (issue with AI interpretation):

```bash
rm structured.json
bun run generate_wrapped.ts
```

If problem persists, the storyboard director needs stronger constraints.

## Tips for Best Results

### ✅ DO:

- Use specific numbers (1200km, not "lots")
- Include context (marathons, projects, etc.)
- Mention 2-5 distinct achievements
- Be concise (1-2 sentences)

### ❌ DON'T:

- Write paragraphs of text
- Use vague terms ("did well", "improved a lot")
- Mix unrelated topics
- Expect literal visual representation

### Example Inputs

**Good**:

> "Ran 1200km and improved VO2 max by 15%"

**Bad**:

> "I did a lot of running this year and got better at it. I also ate healthier and felt great. Overall it was a good year."

**Good**:

> "Published 50 articles, grew audience to 100K, launched 2 products"

**Bad**:

> "I worked on my content creation business and made progress"

## Customization

### Change Number of Clips

Edit `generate_wrapped.ts`:

```typescript
const MAX_CLIP_COUNT = 5; // Default is 3
```

### Modify Visual Style

Edit `generate_wrapped.ts` - find `storyboardDirectorPrompt` and adjust:

- Color palette
- Camera styles
- Pacing preferences
- Visual metaphors

See `PROMPTING_GUIDE.md` for detailed customization options.

## Getting Help

1. Check `README.md` for full documentation
2. Read `PROMPTING_GUIDE.md` for advanced usage
3. Review `CHANGELOG.md` for recent changes
4. Look at example outputs:
   - `achievements.example.json`
   - `structured.example.json`

## Next Steps

After generating your video:

1. **Review** `achievements.json` - Are achievements captured correctly?
2. **Review** `structured.json` - Are visual metaphors interesting?
3. **Watch** `output/final_wrapped.mp4` - Does it match expectations?
4. **Iterate** - Regenerate stages as needed
5. **Share** - Export and share your Year Wrapped!

## Advanced: Parallel Processing

Want to generate multiple videos? Run in separate terminals:

```bash
# Terminal 1
cd project1
bun run generate_wrapped.ts "achievements 1"

# Terminal 2
cd project2
bun run generate_wrapped.ts "achievements 2"
```

Each will generate independently.

---

**Need more help?** See full documentation in `README.md`

**Want to understand the prompts?** Read `PROMPTING_GUIDE.md`

**Ready to customize?** Edit `generate_wrapped.ts`

🎬 Happy creating!
