import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUTPUT_DIR = join(__dirname, "output");
const VIDEO_DIR = join(__dirname, "videos");
const STRUCTURED_JSON_PATH = join(__dirname, "structured.json");
const ACHIEVEMENTS_JSON_PATH = join(__dirname, "achievements.json");
const MAX_CLIP_COUNT = 3;

// ============================================
// STAGE 1: Achievement Extractor
// ============================================
const achievementExtractorPrompt = `
You are an achievement analysis expert. Transform raw user input into clearly separated, compelling achievements.

YOUR TASK:
- Parse the user's messy input about their year
- Extract distinct, meaningful achievements
- For each achievement, provide:
  1. A clear, specific metric or accomplishment
  2. Rich context that makes it impressive and provides detail for visual storytelling
  3. A fun, surprising fact that adds personality
  4. A condensed narration version (for voiceover) that captures the essence in 15-20 words max

OUTPUT REQUIREMENTS:
- Create 2-${MAX_CLIP_COUNT} achievements
- Each achievement should be distinct and celebratory
- Provide RICH context for the visual director (don't hold back on detail)
- Narration should be ultra-concise Spotify Wrapped style: punchy, energetic, memorable
- Keep the energy positive and upbeat
- Numbers should be concrete and impressive
`;

const achievementSchema = z.object({
  achievements: z
    .array(
      z.object({
        metric: z
          .string()
          .describe(
            "The core achievement/metric (e.g., '1200km run', '15% VO2 max improvement')"
          ),
        context: z
          .string()
          .describe(
            "Rich context - why this is impressive, what it involved, the journey (for video context)"
          ),
        funFact: z
          .string()
          .describe(
            "A surprising, fun fact related to this achievement (adds personality and visual inspiration)"
          ),
        narration: z
          .string()
          .max(150)
          .describe(
            "CONDENSED version for voiceover (15-20 words max). Punchy and energetic. Example: 'You ran 1200 kilometers this year. That's like running to Paris. Distance conquered!'"
          ),
        emotionalTone: z
          .enum([
            "triumphant",
            "inspiring",
            "energetic",
            "powerful",
            "celebratory",
          ])
          .describe("The emotional vibe for this achievement"),
      })
    )
    .min(2)
    .max(MAX_CLIP_COUNT),
});

// ============================================
// STAGE 2: Storyboard Director
// ============================================
const storyboardDirectorPrompt = `
You are an elite STORYBOARD DIRECTOR crafting cinematic video sequences for a "year wrapped" style video.

VISUAL MANDATE:
- NO HUMANS EVER - use abstract, symbolic, metaphorical visuals
- Portrait format: 9:16
- Cinematic but UNREALISTIC - embrace surreal, abstract, intense visuals
- Real-world textures with premium, refined execution

AESTHETIC DIRECTION:
- Color palette: WARM GOLD as base + vibrant accents of MAGENTA, CYAN, ELECTRIC BLUE
- High-energy, dynamic camera movements
- Intense animations, quick cuts, smooth transitions
- Emotive and powerful pacing
- Premium, polished production quality

STRICTLY FORBIDDEN:
- NO on-screen text, numbers, or typography
- NO logos or watermarks
- NO human figures, faces, or body parts
- NO cartoons or drawings

AUDIO NOTE:
- Video will have narrator voiceover, visuals carry the emotion

FOR EACH SCENE YOU MUST SPECIFY:
1. Opening shot description (first 2 seconds)
2. Main sequence (middle portion, dynamic action)
3. Closing transition (how it ends/transitions)
4. Camera movement style (tracking, drone, orbit, push-in, etc.)
5. Lighting and color specifics
6. Key visual metaphors/symbols
7. Pacing notes (fast cuts, slow-motion moments, etc.)

THINK LIKE: Premium sports brand ads meet abstract art films meet Spotify Wrapped energy.
`;

const structuredPlanSchema = z.object({
  overallTheme: z
    .string()
    .describe("The unifying theme/narrative of the entire video"),
  colorMood: z
    .string()
    .describe("Specific color grading direction for the whole video"),
  clips: z
    .array(
      z.object({
        // Scene Identification
        sceneTitle: z.string().describe("Internal scene name for reference"),
        emotionalBeat: z
          .string()
          .describe("The emotional moment this scene conveys"),

        // Detailed Visual Breakdown
        openingShot: z
          .string()
          .describe(
            "First 2 seconds - what do we see? Be specific about composition"
          ),
        mainSequence: z
          .string()
          .describe(
            "Middle portion - the dynamic action and movement (10-20 words)"
          ),
        closingMoment: z
          .string()
          .describe(
            "Final moment - how does this scene conclude or transition"
          ),

        // Visual Metaphor
        coreMetaphor: z
          .string()
          .describe(
            "The symbolic/abstract representation (e.g., 'exploding paint powder', 'racing light trails')"
          ),

        // Technical Direction
        cameraMovement: z
          .string()
          .describe(
            "Specific camera style: tracking, crane, drone flythrough, orbit, etc."
          ),
        lighting: z
          .string()
          .describe("Lighting setup and color tones for this specific scene"),
        pacing: z
          .enum([
            "rapid-fire",
            "smooth-flowing",
            "slow-motion-crescendo",
            "mixed-intensity",
          ])
          .describe("The rhythm and speed"),

        // Textures and Details
        textureNotes: z
          .string()
          .describe(
            "Materials, surfaces, environmental details (metal, glass, liquid, particles, etc.)"
          ),

        // Complete Veo Prompt
        veoPrompt: z
          .string()
          .describe(
            "Final comprehensive prompt for Veo video generation model"
          ),

        // Context for narrator
        narratorContext: z
          .string()
          .max(250)
          .describe(
            "What the narrator will say during this scene (for context only, not in video)"
          ),
      })
    )
    .min(2)
    .max(MAX_CLIP_COUNT),
});

const defaultUserPrompt = `
This year I got promoted, I run 1200km in total, I read 10 books, and I traveled to 10 new countries.
`;

type StructuredPlan = z.infer<typeof structuredPlanSchema>;

async function ensureDir(path: string) {
  await mkdir(path, { recursive: true });
}

async function runFFmpeg(inputs: string[], outputPath: string) {
  // Use concat filter instead of concat demuxer for more robust concatenation
  return new Promise<void>((resolve, reject) => {
    // Build input arguments
    const inputArgs: string[] = [];
    for (const input of inputs) {
      inputArgs.push("-i", input);
    }

    // Build filter_complex for concat filter
    // Format: [0:v][0:a][1:v][1:a][2:v][2:a]concat=n=3:v=1:a=1[outv][outa]
    const filterInputs = inputs.map((_, i) => `[${i}:v][${i}:a]`).join("");
    const filterComplex = `${filterInputs}concat=n=${inputs.length}:v=1:a=1[outv][outa]`;

    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-y",
        ...inputArgs,
        "-filter_complex",
        filterComplex,
        "-map",
        "[outv]",
        "-map",
        "[outa]",
        "-c:v",
        "libx264", // Re-encode video for compatibility
        "-preset",
        "medium",
        "-crf",
        "23", // Good quality
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        outputPath,
      ],
      {
        stdio: "inherit",
      }
    );

    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}`));
      }
    });

    ffmpeg.on("error", reject);
  });
}

// ============================================
// STAGE 1: Extract Achievements from User Input
// ============================================
async function extractAchievements(rawUserInput: string) {
  console.log("🎯 Stage 1: Extracting achievements from user input...");

  const response = await generateObject({
    model: openai("gpt-5-nano"),
    system: achievementExtractorPrompt,
    prompt: rawUserInput,
    schema: achievementSchema,
  });

  return response.object;
}

// ============================================
// STAGE 2: Generate Cinematic Storyboard
// ============================================
async function generateStructuredPlan(
  achievements: z.infer<typeof achievementSchema>
) {
  console.log("🎬 Stage 2: Creating cinematic storyboard from achievements...");

  // Format achievements for the director
  const achievementsSummary = achievements.achievements
    .map(
      (a, i) => `
Achievement ${i + 1}:
- Metric: ${a.metric}
- Context: ${a.context}
- Fun Fact: ${a.funFact}
- Emotional Tone: ${a.emotionalTone}
`
    )
    .join("\n");

  const directorPrompt = `
Create a cinematic storyboard for these achievements:

${achievementsSummary}

Remember:
- NO humans, NO text on screen, NO logos
- 9:16 portrait format
- Warm gold + magenta/cyan/electric blue color palette
- Abstract, symbolic, metaphorical visuals only
- Real-world textures, premium feel
- High energy, intense, emotive
`;

  const response = await generateObject({
    model: openai("gpt-5-mini"),
    system: storyboardDirectorPrompt,
    prompt: directorPrompt,
    schema: structuredPlanSchema,
  });

  return response.object;
}

function sanitizeText(text: string) {
  return text
    .replace(/[^a-zA-Z0-9\s.,!?:;-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPrompt(
  clip: StructuredPlan["clips"][number],
  overallTheme: string,
  colorMood: string
) {
  // Use the detailed veoPrompt from the storyboard director
  // Enhance it with technical requirements

  const enhancedPrompt = `
${sanitizeText(clip.veoPrompt)}

NARRATIVE CONTEXT: Part of a ${sanitizeText(overallTheme)} year-in-review video.

TECHNICAL REQUIREMENTS:
- Format: 9:16 portrait aspect ratio
- NO humans, NO faces, NO body parts ever
- NO on-screen text, NO numbers, NO typography, NO logos, NO watermarks
- Abstract and symbolic visuals only
- Color palette: ${sanitizeText(
    colorMood
  )} - warm gold base with magenta, cyan, and electric blue accents
- Real-world textures: ${sanitizeText(clip.textureNotes)}
- Camera work: ${sanitizeText(clip.cameraMovement)}
- Lighting: ${sanitizeText(clip.lighting)}
- Pacing: ${clip.pacing}
- Premium, refined, polished production quality
- Cinematic but surreal and unrealistic
- High-energy, emotive, intense
`.trim();

  return enhancedPrompt;
}

// ============================================
// Normalize Audio Duration
// ============================================
async function normalizeAudioDuration(
  inputPath: string,
  outputPath: string,
  targetDuration: number
) {
  return new Promise<void>((resolve, reject) => {
    // First, get the duration of the input audio
    const ffprobe = spawn("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      inputPath,
    ]);

    let durationOutput = "";
    ffprobe.stdout.on("data", (data) => {
      durationOutput += data.toString();
    });

    ffprobe.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffprobe exited with code ${code}`));
        return;
      }

      const currentDuration = parseFloat(durationOutput.trim());

      // If duration is very close to target (within 0.5s), just copy the file
      // For 8-second videos, 0.5s difference is acceptable
      if (Math.abs(currentDuration - targetDuration) < 0.5) {
        const ffmpeg = spawn("ffmpeg", [
          "-y",
          "-i",
          inputPath,
          "-c:a",
          "libmp3lame", // Use mp3 codec for .mp3 files
          "-b:a",
          "192k",
          outputPath,
        ]);

        ffmpeg.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`ffmpeg copy exited with code ${code}`));
          }
        });

        ffmpeg.on("error", reject);
        return;
      }

      // If audio is shorter, pad with silence at the end
      if (currentDuration < targetDuration) {
        const ffmpeg = spawn("ffmpeg", [
          "-y",
          "-i",
          inputPath,
          "-af",
          `apad=pad_dur=${targetDuration - currentDuration}`,
          "-c:a",
          "libmp3lame", // Use mp3 codec for .mp3 files
          "-b:a",
          "192k",
          outputPath,
        ]);

        ffmpeg.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`ffmpeg pad exited with code ${code}`));
          }
        });

        ffmpeg.on("error", reject);
      } else {
        // If audio is longer, adjust tempo to fit within target duration
        const tempo = currentDuration / targetDuration;

        // atempo filter has limits (0.5 to 2.0), so we need to chain them if tempo > 2.0
        let tempoFilters = "";
        if (tempo <= 2.0) {
          tempoFilters = `atempo=${tempo.toFixed(3)}`;
        } else if (tempo <= 4.0) {
          // Chain two atempo filters
          tempoFilters = `atempo=2.0,atempo=${(tempo / 2.0).toFixed(3)}`;
        } else {
          // For extreme cases, chain three atempo filters
          const firstStage = 2.0;
          const secondStage = Math.min(2.0, tempo / firstStage);
          const thirdStage = tempo / (firstStage * secondStage);
          tempoFilters = `atempo=${firstStage.toFixed(
            3
          )},atempo=${secondStage.toFixed(3)},atempo=${thirdStage.toFixed(3)}`;
        }

        const ffmpeg = spawn(
          "ffmpeg",
          [
            "-y",
            "-i",
            inputPath,
            "-af",
            tempoFilters,
            "-c:a",
            "libmp3lame", // Use mp3 codec for .mp3 files
            "-b:a",
            "192k",
            outputPath,
          ],
          {
            stdio: "pipe", // Capture stderr to see actual error
          }
        );

        let errorOutput = "";
        ffmpeg.stderr?.on("data", (data) => {
          errorOutput += data.toString();
        });

        ffmpeg.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(
              new Error(
                `ffmpeg tempo exited with code ${code}. Error: ${errorOutput}`
              )
            );
          }
        });

        ffmpeg.on("error", reject);
      }
    });

    ffprobe.on("error", reject);
  });
}

// ============================================
// Generate Narration Audio
// ============================================
async function generateNarration(
  achievement: z.infer<typeof achievementSchema>["achievements"][number],
  index: number
) {
  const rawAudioPath = join(
    VIDEO_DIR,
    `narration_${String(index + 1).padStart(2, "0")}_raw.mp3`
  );
  const audioPath = join(
    VIDEO_DIR,
    `narration_${String(index + 1).padStart(2, "0")}.mp3`
  );

  // Check if normalized narration already exists
  if (existsSync(audioPath)) {
    console.log(
      `  🎙️  Narration already exists, skipping TTS generation: ${audioPath}`
    );
    return audioPath;
  }

  console.log(`  🎙️  Generating narration for achievement ${index + 1}...`);

  // Use the pre-condensed narration field designed for 8-second timing
  const narrationScript = achievement.narration;

  // Validate timing - rough estimate: average speaking rate is 2.5-3 words per second
  const wordCount = narrationScript.split(/\s+/).length;
  const estimatedSeconds = wordCount / 2.8; // Assuming slightly faster pace

  console.log(`     Narration: "${narrationScript}"`);
  console.log(
    `     Word count: ${wordCount} words (~${estimatedSeconds.toFixed(
      1
    )}s at natural pace)`
  );

  if (estimatedSeconds > 7.5) {
    console.warn(
      `     ⚠️  WARNING: Narration may be too long for 8 seconds! Consider regenerating achievements.`
    );
  } else {
    console.log(`     ✅ Narration timing looks good!`);
  }

  // Use OpenAI TTS API
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable for TTS");
  }

  // Calculate optimal TTS speed based on word count
  // Target: fit comfortably in ~7 seconds to leave buffer
  let ttsSpeed = 1.0;
  if (wordCount > 20) {
    // For longer narrations, speed up proportionally
    ttsSpeed = Math.min(1.25, (wordCount / 20) * 1.1);
    console.log(
      `     Adjusting TTS speed to ${ttsSpeed.toFixed(2)}x to fit timing`
    );
  }

  // Only generate raw audio if it doesn't exist
  if (!existsSync(rawAudioPath)) {
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "tts-1",
        voice: "onyx", // Options: alloy, echo, fable, onyx, nova, shimmer
        input: narrationScript,
        speed: ttsSpeed,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to generate narration: ${error}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(rawAudioPath, buffer);

    console.log(`     Raw audio saved to ${rawAudioPath}`);
  } else {
    console.log(`     Raw audio already exists: ${rawAudioPath}`);
  }

  // Normalize audio to exactly 8 seconds to match Veo video duration
  console.log(`     Normalizing audio to 8 seconds...`);
  await normalizeAudioDuration(rawAudioPath, audioPath, 8.0);
  console.log(`     Normalized audio saved to ${audioPath}`);

  return audioPath;
}

// ============================================
// Combine Video and Audio
// ============================================
async function combineVideoAndAudio(
  videoPath: string,
  audioPath: string,
  outputPath: string
) {
  // First, check if video has audio track using ffprobe
  return new Promise<void>((resolve, reject) => {
    const ffprobe = spawn("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "stream=codec_type",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      videoPath,
    ]);

    let probeOutput = "";
    ffprobe.stdout.on("data", (data) => {
      probeOutput += data.toString();
    });

    ffprobe.on("close", (code) => {
      if (code !== 0) {
        // If ffprobe fails, assume no audio and proceed
        probeOutput = "";
      }

      const hasAudio = probeOutput.trim() === "audio";

      // Build ffmpeg command based on whether video has audio
      let ffmpegArgs: string[];

      if (hasAudio) {
        // Video has audio - mix both tracks
        ffmpegArgs = [
          "-y",
          "-i",
          videoPath,
          "-i",
          audioPath,
          "-filter_complex",
          "[0:a][1:a]amix=inputs=2:duration=shortest:dropout_transition=0,volume=1.0[aout]",
          "-map",
          "0:v",
          "-map",
          "[aout]",
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-shortest",
          outputPath,
        ];
      } else {
        // Video has no audio - just add narration
        ffmpegArgs = [
          "-y",
          "-i",
          videoPath,
          "-i",
          audioPath,
          "-map",
          "0:v",
          "-map",
          "1:a",
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-shortest",
          outputPath,
        ];
      }

      const ffmpeg = spawn("ffmpeg", ffmpegArgs, {
        stdio: "inherit",
      });

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(`ffmpeg video+audio merge exited with code ${code}`)
          );
        }
      });

      ffmpeg.on("error", reject);
    });

    ffprobe.on("error", (err) => {
      // If ffprobe fails completely, try simple add (no mixing)
      console.warn("ffprobe failed, assuming video has no audio:", err.message);

      const ffmpeg = spawn(
        "ffmpeg",
        [
          "-y",
          "-i",
          videoPath,
          "-i",
          audioPath,
          "-map",
          "0:v",
          "-map",
          "1:a",
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-shortest",
          outputPath,
        ],
        {
          stdio: "inherit",
        }
      );

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(`ffmpeg video+audio merge exited with code ${code}`)
          );
        }
      });

      ffmpeg.on("error", reject);
    });
  });
}

async function generateClip(
  clip: StructuredPlan["clips"][number],
  achievement: z.infer<typeof achievementSchema>["achievements"][number],
  index: number,
  overallTheme: string,
  colorMood: string
) {
  const rawVideoPath = join(
    VIDEO_DIR,
    `clip_${String(index + 1).padStart(2, "0")}_raw.mp4`
  );
  const finalVideoPath = join(
    VIDEO_DIR,
    `clip_${String(index + 1).padStart(2, "0")}.mp4`
  );

  // Check if final video (with audio) already exists
  //   if (existsSync(finalVideoPath)) {
  //     console.log(`\n📹 Clip ${index + 1}: ${clip.sceneTitle}`);
  //     console.log(`   ✅ Already exists, skipping generation: ${finalVideoPath}`);
  //     return finalVideoPath;
  //   }

  const descriptivePrompt = buildPrompt(clip, overallTheme, colorMood);

  // Check if raw video already exists, if not generate it
  if (!existsSync(rawVideoPath)) {
    console.log(`Generating clip ${index + 1}...`);

    console.log(`\n📹 Clip ${index + 1}: ${clip.sceneTitle}`);
    console.log(`   Emotional Beat: ${clip.emotionalBeat}`);
    console.log(`   Metaphor: ${clip.coreMetaphor}`);
    console.log(`   Narrator Context: ${clip.narratorContext}`);
    console.log(`\n   Veo Prompt:\n   ${descriptivePrompt}\n`);

    // Use Google's Veo API with official REST endpoint
    const apiKey =
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      "";
    const baseUrl = "https://generativelanguage.googleapis.com/v1beta";
    // const model = "veo-3.0-fast-generate-001"; // or veo-3.0-fast-generate-001 for faster generation
    const model = "veo-2.0-generate-001";

    // Start video generation using the official predictLongRunning endpoint
    const createUrl = `${baseUrl}/models/${model}:predictLongRunning`;
    const createResponse = await fetch(createUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        instances: [
          {
            prompt: descriptivePrompt,
          },
        ],
        parameters: {
          aspectRatio: "9:16",
          negativePrompt:
            "humans, people, faces, bodies, hands, persons, cartoon, drawing, anime, text, words, numbers, letters, typography, logos, watermarks, low quality, blurry",
        },
      }),
    });

    if (!createResponse.ok) {
      const error = await createResponse.text();
      throw new Error(`Failed to create video: ${error}`);
    }

    const createData = (await createResponse.json()) as { name: string };
    const operationName = createData.name;

    console.log(`  Veo job started for clip ${index + 1}: ${operationName}`);

    // Poll for completion
    type OperationData = {
      done?: boolean;
      error?: unknown;
      response?: {
        generateVideoResponse?: {
          generatedSamples?: Array<{
            video?: {
              uri?: string;
            };
          }>;
        };
      };
    };
    let operationData: OperationData | undefined;

    while (true) {
      const pollUrl = `${baseUrl}/${operationName}`;
      const pollResponse = await fetch(pollUrl, {
        headers: {
          "x-goog-api-key": apiKey,
        },
      });

      if (!pollResponse.ok) {
        const error = await pollResponse.text();
        throw new Error(`Failed to poll operation: ${error}`);
      }

      operationData = (await pollResponse.json()) as OperationData;

      if (operationData.done) {
        break;
      }

      console.log(`  Veo progress clip ${index + 1}: in progress...`);

      await new Promise((resolve) => setTimeout(resolve, 10000)); // Poll every 10 seconds as recommended
    }

    if (!operationData) {
      throw new Error("No operation data received");
    }

    if (operationData.error) {
      throw new Error(
        `Veo job ${operationName} failed: ${JSON.stringify(
          operationData.error
        )}`
      );
    }

    console.log(`  Veo job completed for clip ${index + 1}, downloading...`);

    // Download the video using the correct response path
    const videoUri =
      operationData.response?.generateVideoResponse?.generatedSamples?.[0]
        ?.video?.uri;
    if (!videoUri) {
      throw new Error("No video URI in response");
    }

    const videoResponse = await fetch(videoUri, {
      headers: {
        "x-goog-api-key": apiKey,
      },
    });
    if (!videoResponse.ok) {
      throw new Error(`Failed to download video: ${videoResponse.statusText}`);
    }

    const arrayBuffer = await videoResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(rawVideoPath, buffer);

    console.log(`  Clip ${index + 1} (video only) saved to ${rawVideoPath}`);
  } else {
    console.log(
      `  Raw video already exists, skipping Veo generation: ${rawVideoPath}`
    );
  }

  // Generate narration audio
  const audioPath = await generateNarration(achievement, index);

  // Combine video and audio
  console.log(`  Combining video and audio for clip ${index + 1}...`);
  await combineVideoAndAudio(rawVideoPath, audioPath, finalVideoPath);

  console.log(
    `  ✅ Clip ${index + 1} with narration saved to ${finalVideoPath}`
  );

  return finalVideoPath;
}

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    console.error(
      "Missing OPENAI_API_KEY environment variable (needed for TTS narration)."
    );
    process.exit(1);
  }

  const rawUserInput = process.argv.slice(2).join(" ") || defaultUserPrompt;

  await ensureDir(VIDEO_DIR);
  await ensureDir(OUTPUT_DIR);

  console.log("\n" + "=".repeat(60));
  console.log("🎬 YEAR WRAPPED VIDEO GENERATOR - Two-Stage Production");
  console.log("=".repeat(60) + "\n");

  // ============================================
  // STAGE 1: Extract Achievements
  // ============================================
  let achievements = null;

  if (existsSync(ACHIEVEMENTS_JSON_PATH)) {
    achievements = JSON.parse(
      readFileSync(ACHIEVEMENTS_JSON_PATH, "utf8").toString()
    );
    console.log(`✅ Achievements loaded from ${ACHIEVEMENTS_JSON_PATH}\n`);
  } else {
    console.log(`📝 User Input: "${rawUserInput}"\n`);
    achievements = await extractAchievements(rawUserInput);
    writeFileSync(
      ACHIEVEMENTS_JSON_PATH,
      JSON.stringify(achievements, null, 2)
    );
    console.log(
      `\n✅ Achievements extracted and saved to ${ACHIEVEMENTS_JSON_PATH}`
    );
    console.log(`   Found ${achievements.achievements.length} achievements:\n`);
    achievements.achievements.forEach((a, i) => {
      console.log(`   ${i + 1}. ${a.metric}`);
      console.log(`      → ${a.funFact}`);
    });
    console.log("");
  }

  // ============================================
  // STAGE 2: Generate Storyboard
  // ============================================
  let storyboard = null;

  if (existsSync(STRUCTURED_JSON_PATH)) {
    storyboard = JSON.parse(
      readFileSync(STRUCTURED_JSON_PATH, "utf8").toString()
    );
    console.log(`✅ Storyboard loaded from ${STRUCTURED_JSON_PATH}\n`);
  } else {
    storyboard = await generateStructuredPlan(achievements);
    writeFileSync(STRUCTURED_JSON_PATH, JSON.stringify(storyboard, null, 2));
    console.log(`\n✅ Storyboard created and saved to ${STRUCTURED_JSON_PATH}`);
    console.log(`   Theme: ${storyboard.overallTheme}`);
    console.log(`   Color Mood: ${storyboard.colorMood}`);
    console.log(`   Scenes: ${storyboard.clips.length}\n`);
  }

  // ============================================
  // STAGE 3: Generate Video Clips
  // ============================================
  console.log("=".repeat(60));
  console.log("🎥 GENERATING VIDEO CLIPS WITH VEO");
  console.log("=".repeat(60) + "\n");

  const videoPaths: string[] = [];

  for (const [index, clip] of storyboard.clips.entries()) {
    const achievement = achievements.achievements[index];
    const clipPath = await generateClip(
      clip,
      achievement,
      index,
      storyboard.overallTheme,
      storyboard.colorMood
    );
    videoPaths.push(clipPath);
  }

  // ============================================
  // STAGE 4: Stitch Final Video
  // ============================================
  const outputPath = join(OUTPUT_DIR, "final_wrapped.mp4");

  console.log("\n" + "=".repeat(60));
  console.log("🎞️  STITCHING FINAL VIDEO");
  console.log("=".repeat(60) + "\n");

  await runFFmpeg(videoPaths, outputPath);

  console.log("\n" + "=".repeat(60));
  console.log("✨ COMPLETE! Final video created:");
  console.log(`   ${outputPath}`);
  console.log("=".repeat(60) + "\n");
}

main().catch((error) => {
  console.error("Error generating wrapped video:", error);
  process.exit(1);
});
