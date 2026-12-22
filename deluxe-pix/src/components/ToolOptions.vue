<script setup lang="ts">
import
{
  activeToolName,
  pencilSize,
  eraserSize,
  setBrushSize,
  brushMinSize,
  brushMaxSize,
  pencilOpacity,
  bucketOpacity,
  setToolOpacity,
  opacityMin,
  opacityMax,
  addNewColors,
  project,
  type BrushTool,
  type OpacityTool,
} from '../editorState';
import PixelSlider from './PixelSlider.vue';

function applyTypedBrushSize(tool: BrushTool, event: Event): void
{
  const input = event.target as HTMLInputElement;
  let currentValue = pencilSize.value;
  if (tool === 'eraser')
    currentValue = eraserSize.value;
  const text = input.value.trim();
  const typedValue = Number(text);

  // Not a whole number (empty, letters, 1.5): show the current value again.
  // The empty check is needed because Number('') is 0, not an error.
  if (text === '' || Number.isInteger(typedValue) === false)
  {
    input.value = String(currentValue);
    return;
  }

  let value = typedValue;

  value = Math.max(brushMinSize, Math.min(value, brushMaxSize));

  // Vue only rewrites the field when the bound value changes, so show the final number ourselves
  input.value = String(value);

  setBrushSize(tool, value);
}

function applyTypedOpacity(tool: OpacityTool, event: Event): void
{
  const input = event.target as HTMLInputElement;
  let currentValue = pencilOpacity.value;
  if (tool === 'bucket')
    currentValue = bucketOpacity.value;
  const text = input.value.trim();
  const typedValue = Number(text);

  // Not a whole number (empty, letters, 1.5): show the current value again.
  // The empty check is needed because Number('') is 0, not an error.
  if (text === '' || Number.isInteger(typedValue) === false)
  {
    input.value = String(currentValue);
    return;
  }

  let value = typedValue;

  value = Math.max(opacityMin, Math.min(value, opacityMax));

  // Vue only rewrites the field when the bound value changes, so show the final number ourselves
  input.value = String(value);

  setToolOpacity(tool, value);
}

</script>


<template>
  <section class="tool-options" aria-label="Tool settings">
    <!-- One block per tool. Only the active tool's block is on the page -->
    <div v-if="activeToolName === 'pencil'" class="tool-option">
      <PixelSlider
        label="Size"
        :value="pencilSize"
        :min="brushMinSize"
        :max="brushMaxSize"
        :disabled="false"
        thumb-color="#CC3333"
        @input="setBrushSize('pencil', $event)"
      />
      <div class="option-label">
        <span>Size</span>
        <input
            type="text"
            inputmode="numeric"
            maxlength="3"
            class="option-value"
            :value="pencilSize"
            @change="applyTypedBrushSize('pencil', $event)"
        />
      </div>
      <PixelSlider
        label="Opacity"
        :value="pencilOpacity"
        :min="opacityMin"
        :max="opacityMax"
        :disabled="false"
        thumb-color="#CC3333"
        @input="setToolOpacity('pencil', $event)"
      />
      <div class="option-label stacked">
        <span>Opacity</span>
        <!-- <span>{{ pencilOpacity }}</span> -->
        <input
            type="text"
            inputmode="numeric"
            maxlength="3"
            class="option-value"
            :value="pencilOpacity"
            @change="applyTypedOpacity('pencil', $event)"
        />
      </div>
    </div>
    <div v-else-if="activeToolName === 'eraser'" class="tool-option">
      <PixelSlider
        label="Size"
        :value="eraserSize"
        :min="brushMinSize"
        :max="brushMaxSize"
        :disabled="false"
        thumb-color="#CC3333"
        @input="setBrushSize('eraser', $event)"
      />
      <div class="option-label">
        <span>Size</span>
        <input
            type="text"
            inputmode="numeric"
            maxlength="3"
            class="option-value"
            :value="eraserSize"
            @change="applyTypedBrushSize('eraser', $event)"
        />
      </div>
    </div>
    <div v-else-if="activeToolName === 'paintbucket'" class="tool-option">
      <PixelSlider
        label="Opacity"
        :value="bucketOpacity"
        :min="opacityMin"
        :max="opacityMax"
        :disabled="false"
        thumb-color="#CC3333"
        @input="setToolOpacity('bucket', $event)"
      />
      <div class="option-label stacked">
        <span>Opacity</span>
        <input
            type="text"
            inputmode="numeric"
            maxlength="3"
            class="option-value"
            :value="bucketOpacity"
            @change="applyTypedOpacity('bucket', $event)"
        />
      </div>
    </div>
    <!-- FreeColor only, for the tools that can blend -->
    <label
      v-if="project.colorMode === 'free' && (activeToolName === 'pencil' || activeToolName === 'paintbucket')"
      class="tool-option option-check"
    >
      <span>Add new colors</span>
      <input type="checkbox" v-model="addNewColors" />
    </label>
  </section>
</template>

<style scoped>
.tool-options
{
  box-sizing: border-box;
  width: 72px;                  /* two icons, plus the toolbar's 4px padding on each side */
  padding: 4px 2px;
}

.tool-option
{
  font-family: monospace;
  font-size: 0.75rem;
  line-height: 18px;
}

/* Small, flat arrows. :deep() reaches into PixelSlider, as in MenuBar.vue */
.tool-options :deep(.step-button)
{
  flex: 0 0 10px;               /* exactly 10px wide; the track takes the rest */
  padding: 0;
  border: 0;
  background: none;
}

/* The name on the left, the number on the right */
.option-label
{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 2px;
  margin-bottom: 8px;           /* space before the next setting */
}

/* For long names: the name on one line, the number below it */
.option-label.stacked
{
  flex-direction: column;       /* stack downwards instead of side by side */
  align-items: stretch;         /* the name uses the full width, starting at the left */
}

.option-label.stacked .option-value
{
  align-self: flex-end;         /* only the number field moves to the right */
}

/* Works for both the <span> now and the <input> */
.option-value
{
  box-sizing: border-box;
  width: calc(3ch + 8px);       /* three digits, plus padding and border */
  height: 18px;
  padding: 0 2px;
  border: 2px solid #000000;
  border-radius: 0;
  font-family: monospace;
  font-size: inherit;
  line-height: 14px;
  text-align: right;
}

/* A checkbox setting: the name above, the box below it on the right */
.option-check
{
  display: flex;
  flex-direction: column;       /* name first, box under it */
  padding: 0 2px;               /* lines up with the other names */
}

/* Square box, the same look as in PaletteGrid.vue */
.option-check input
{
  appearance: none;             /* turn off the browser's own box */
  align-self: flex-end;         /* to the right, like the number fields */
  width: 16px;
  height: 16px;
  margin: 0;
  background: #444455;
  border: 2px solid #000000;
  border-radius: 0;
  cursor: pointer;
}

.option-check input:checked
{
  background: #ff5577;
  box-shadow: inset 0 0 0 1px #dd4433;
}

.option-check input:focus-visible
{
  outline: 2px solid #ffffff;
  outline-offset: 1px;
}
</style>