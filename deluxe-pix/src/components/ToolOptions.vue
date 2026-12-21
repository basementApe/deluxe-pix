<script setup lang="ts">
import { activeToolName, pencilSize, eraserSize, setBrushSize, brushMinSize, brushMaxSize, type BrushTool } from '../editorState';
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
}

/* Works for both the <span> now and the <input> in task 2 */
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
</style>