import { triggerRef } from 'vue';
import { project, getSelectedSlot, setSelectedSlot } from './editorState';
import type { ColorButton } from './editorState';
import { findSlotForColor } from './paletteSlots';
import { recordSlotTake } from './history';

// Everything that chooses or changes the primary and secondary colours lives here.
// PalettePanel.vue only shows the colours and passes clicks and slider moves on to these functions.


// ---------- Picking (FreeColor: the chart and the hex field) ----------

// Makes a colour the primary or secondary colour without changing the image.
// A colour already in the palette reuses its slot; a new one takes over an unused slot.
// Returns false when every slot is in use, so the caller can keep its old state.
export function pickColor(color: string, button: ColorButton): boolean
{
  const otherSelectedSlot = getSelectedSlot(getOtherButton(button));
  const slot = findSlotForColor(project.value, color, otherSelectedSlot);

  if (slot === -1)
  {
    showPaletteFullMessage();
    return false;
  }

  // A taken-over slot gets the new colour. Recorded before the selection moves,
  // so undo knows which slot to go back to.
  if (project.value.palette[slot] !== color)
  {
    recordSlotTake(slot, project.value.palette[slot], color, button, getSelectedSlot(button));
    project.value.palette[slot] = color;
    triggerRef(project);
  }

  setSelectedSlot(button, slot);
  return true;
}

// Transparency is always slot 0, in both modes
export function pickTransparent(button: ColorButton): void
{
  setSelectedSlot(button, 0);
}


// ---------- Shared ----------

function getOtherButton(button: ColorButton): ColorButton
{
  if (button === 'primary')
  {
    return 'secondary';
  }

  return 'primary';
}

// Placeholder until the app has its own notifications
export function showPaletteFullMessage(): void
{
  window.alert('All 256 colours are in use. Reduce the number of colours, or switch to Indexed mode.');
}