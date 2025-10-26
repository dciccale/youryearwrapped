# Prompting Strategy Guide

This document explains the prompting architecture and best practices used in the Year Wrapped Video Generator.

## 🏗️ Architecture Overview

The system uses a **two-stage agentic architecture** where each AI agent has a specialized role:

### Stage 1: Achievement Extractor (Analyst Role)

**Purpose**: Parse messy user input and structure it into clear, compelling achievements

**Key Responsibilities**:

- Extract distinct metrics and accomplishments
- Add context to make achievements impressive
- Generate surprising, personality-driven fun facts
- Assign emotional tones for downstream processing

**Model**: GPT-4o (requires strong reasoning for context extraction)

### Stage 2: Storyboard Director (Creative Role)

**Purpose**: Transform structured achievements into detailed cinematic sequences

**Key Responsibilities**:

- Create visual metaphors for abstract concepts
- Design shot-by-shot breakdowns
- Specify technical camera and lighting details
- Craft comprehensive prompts for video generation
- Maintain narrative cohesion across clips

**Model**: GPT-4o (requires creative reasoning and technical knowledge)

---

## 🎯 Stage 1: Achievement Extractor

### Prompt Design Philosophy

The extractor prompt focuses on:

1. **Clarity over creativity** - Parse what's actually said
2. **Structure over style** - Organize information systematically
3. **Enhancement without invention** - Add context, don't fabricate

### Schema Design

```typescript
{
  metric: string          // The core number/achievement
  context: string         // Why it's impressive
  funFact: string         // Surprising comparative fact
  emotionalTone: enum     // For downstream emotional direction
}
```

**Why this structure?**

- `metric`: Keeps the core achievement clear and factual
- `context`: Bridges raw data to human meaning
- `funFact`: Adds personality and shareability
- `emotionalTone`: Guides the director's creative choices

### Example Transformations

**Input**: "I ran 1200km and improved VO2 max by 15%"

**Output**:

```json
{
  "metric": "1200 kilometers run",
  "context": "Conquered diverse terrain across all seasons",
  "funFact": "That's equivalent to running 28.5 marathons!",
  "emotionalTone": "triumphant"
}
```

---

## 🎬 Stage 2: Storyboard Director

### Prompt Design Philosophy

The director prompt is the most critical component. It must:

1. **Establish strict visual constraints** (no humans, no text)
2. **Define aesthetic direction** (colors, mood, energy)
3. **Provide technical vocabulary** (camera movements, lighting terms)
4. **Inspire creative metaphors** (abstract representations)
5. **Emphasize output format** (portrait 9:16)

### Visual Mandate Section

```
VISUAL MANDATE:
- NO HUMANS EVER - use abstract, symbolic, metaphorical visuals
- Portrait format: 9:16
- Cinematic but UNREALISTIC - embrace surreal, abstract, intense visuals
- Real-world textures with premium, refined execution
```

**Why this works**:

- ALL CAPS for absolute constraints prevents violations
- "UNREALISTIC" gives permission for creative freedom
- "premium, refined" maintains quality expectations

### Aesthetic Direction

```
AESTHETIC DIRECTION:
- Color palette: WARM GOLD as base + vibrant accents of MAGENTA, CYAN, ELECTRIC BLUE
- High-energy, dynamic camera movements
- Intense animations, quick cuts, smooth transitions
- Emotive and powerful pacing
- Premium, polished production quality
```

**Color Psychology**:

- **Gold**: Achievement, success, premium quality
- **Magenta**: Energy, passion, intensity
- **Cyan**: Technology, precision, clarity
- **Electric Blue**: Power, momentum, excitement

### Forbidden Elements

```
STRICTLY FORBIDDEN:
- NO on-screen text, numbers, or typography
- NO logos or watermarks
- NO human figures, faces, or body parts
- NO cartoons or drawings
```

**Critical**: These must be repeated in multiple places:

1. In the system prompt
2. In the schema descriptions
3. In the final Veo prompt

### Schema Design - Comprehensive Breakdown

```typescript
{
  // High-level
  overallTheme: string
  colorMood: string

  clips: [{
    // Identity
    sceneTitle: string
    emotionalBeat: string

    // Shot breakdown (Director's vision)
    openingShot: string      // First 2 seconds
    mainSequence: string     // Middle action
    closingMoment: string    // Ending/transition

    // Creative direction
    coreMetaphor: string     // The "what it represents"

    // Technical specs
    cameraMovement: string   // How camera moves
    lighting: string         // Light setup
    pacing: enum            // Rhythm
    textureNotes: string    // Materials/surfaces

    // Output
    veoPrompt: string       // Final comprehensive prompt
    narratorContext: string // Voice-over context
  }]
}
```

**Why so detailed?**

- **openingShot/mainSequence/closingMoment**: Forces temporal thinking
- **coreMetaphor**: Ensures abstract/symbolic representation
- **Technical specs**: Gives Veo concrete direction
- **veoPrompt**: AI synthesizes all details into one prompt
- **narratorContext**: Keeps audio in mind

---

## 🎥 Stage 3: Final Veo Prompt Construction

### buildPrompt() Function Strategy

The final prompt sent to Veo combines:

1. **AI-generated veoPrompt** (from storyboard director)
2. **Technical requirements** (hard constraints)
3. **Context** (overall theme, color mood)

```typescript
function buildPrompt(clip, overallTheme, colorMood) {
  return `
    ${clip.veoPrompt}
    
    NARRATIVE CONTEXT: ${overallTheme}
    
    TECHNICAL REQUIREMENTS:
    - Format: 9:16 portrait
    - NO humans, faces, body parts
    - NO text, numbers, typography, logos, watermarks
    - Abstract and symbolic visuals only
    - Color palette: ${colorMood}
    - Real-world textures: ${clip.textureNotes}
    - Camera: ${clip.cameraMovement}
    - Lighting: ${clip.lighting}
    - Pacing: ${clip.pacing}
    - Premium, refined, polished
    - Cinematic but surreal
    - High-energy, emotive, intense
  `;
}
```

### Negative Prompts for Veo

```typescript
negativePrompt: "humans, people, faces, bodies, hands, persons,
                 cartoon, drawing, anime, text, words, numbers,
                 letters, typography, logos, watermarks,
                 low quality, blurry"
```

**Strategy**: Include every possible variant of forbidden elements.

---

## 🎨 Visual Metaphor Examples

Good metaphors are:

- **Abstract but recognizable**
- **Dynamic (capable of movement)**
- **Symbolic of the achievement**
- **Visually interesting**

### Achievement → Metaphor Mapping

| Achievement         | Bad Metaphor             | Good Metaphor                          |
| ------------------- | ------------------------ | -------------------------------------- |
| Distance run        | Person running           | Golden trails flowing through space    |
| VO2 max improvement | Heart diagram            | Expanding crystalline structures       |
| Consistency         | Calendar with checkmarks | Golden plates cascading into explosion |
| Learning            | Book opening             | Neural network of electric connections |
| Growth              | Bar chart                | Organic structures blooming with light |

**Key Insight**: Never use literal representations. Always find abstract, visual, dynamic alternatives.

---

## 📐 Technical Specifications

### Camera Movements

- **Tracking**: Following alongside movement
- **Drone flythrough**: Aerial perspective moving forward
- **Orbital**: Circular motion around subject
- **Push-in**: Moving toward subject (emotional)
- **Pull-back**: Moving away (reveal scale)
- **Crane**: Vertical movement

### Lighting Setups

- **Backlit**: Light from behind (ethereal, glowing)
- **Rim lighting**: Edge lighting (separation, drama)
- **Key light**: Main light source (defines form)
- **Fill light**: Softens shadows
- **Volumetric**: Light beams through atmosphere

### Pacing Options

- **rapid-fire**: Quick cuts, intense energy
- **smooth-flowing**: Continuous motion, elegant
- **slow-motion-crescendo**: Builds to climax
- **mixed-intensity**: Varied rhythm

### Texture Vocabulary

- Liquid metal, glass, crystalline
- Particles, powder, smoke
- Plasma, energy, light rays
- Reflections, refractions
- Atmospheric fog, volumetric effects

---

## 🔄 Iterative Improvement

### If videos have humans:

1. Strengthen negative prompt
2. Add more abstract metaphor guidance
3. Emphasize "symbolic only" in director prompt

### If videos lack energy:

1. Increase "explosive", "dynamic", "intense" language
2. Add more camera movement specifications
3. Include particle systems and effects

### If colors are wrong:

1. Be more specific in colorMood
2. Add color to lighting specifications
3. Include color in texture notes

### If composition is poor:

1. Add more camera framing details
2. Specify shot sizes (wide, close, etc.)
3. Include rule-of-thirds guidance

---

## 💡 Best Practices

### DO:

✅ Use specific, technical language
✅ Repeat critical constraints multiple times
✅ Provide temporal structure (beginning/middle/end)
✅ Include texture and material details
✅ Specify both what to include AND exclude
✅ Give permission for creative interpretation
✅ Use cinematic vocabulary

### DON'T:

❌ Use vague terms like "cool" or "nice"
❌ Rely on single-mention of constraints
❌ Assume AI understands implications
❌ Skip technical specifications
❌ Use only positive prompts (need negatives too)
❌ Overconstrain creativity
❌ Use jargon without definition

---

## 🧪 Testing Strategy

When testing new prompts:

1. **Start simple**: Test with basic achievement
2. **Check constraints**: Do videos violate rules?
3. **Evaluate creativity**: Are metaphors interesting?
4. **Assess cohesion**: Do clips feel unified?
5. **Iterate systematically**: Change one thing at a time

### Evaluation Criteria

Rate each output on:

- **Constraint adherence** (0-10): No humans, no text?
- **Visual interest** (0-10): Engaging and dynamic?
- **Metaphor quality** (0-10): Abstract but meaningful?
- **Technical execution** (0-10): Premium feel?
- **Emotional resonance** (0-10): Captures the feeling?

Target: 8+ on all dimensions

---

## 🚀 Advanced Techniques

### Technique 1: Progressive Disclosure

Build complexity across clips:

- Clip 1: Simple metaphor
- Clip 2: More complex visuals
- Clip 3: Culminating spectacle

### Technique 2: Visual Motifs

Carry elements across clips:

- Consistent color progression
- Recurring particle systems
- Shape evolution

### Technique 3: Emotional Arc

Structure emotional beats:

- Build → Sustain → Release
- Question → Journey → Answer
- Challenge → Struggle → Triumph

---

## 📚 References

### Inspiration Sources

- Premium sports brand ads (Nike, Adidas)
- Spotify Wrapped visual style
- Abstract motion design (Beeple, FITC)
- Cinematic color grading (Blade Runner 2049)

### Technical Resources

- Cinematography terms: [studiobinder.com](https://www.studiobinder.com/blog/types-of-camera-movements-in-film/)
- Color theory: Film color palettes
- Motion design: After Effects terminology

---

## 🎓 Conclusion

The key to effective prompting in this system is:

1. **Separation of concerns**: Analyst vs Director roles
2. **Specificity**: Technical details matter
3. **Repetition**: Critical constraints need reinforcement
4. **Structure**: Temporal and spatial organization
5. **Balance**: Constraint + creative freedom

This architecture allows for:

- Consistent quality output
- Easy iteration and improvement
- Scalable creativity
- Predictable results with room for surprise

**Remember**: Great prompts are prescriptive about constraints and descriptive about possibilities.
