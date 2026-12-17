import { triggerRef } from 'vue';
import { project, primaryColorIndex, secondaryColorIndex, getSelectedSlot, setSelectedSlot } from './editorState';
import type { ColorButton } from './editorState';
import { countSlotUsage, findSlotForColor, findSlotWithColor, findUnusedSlot } from './paletteSlots';
import { recordPaletteChange, recordSlotTake } from './history';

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


// ---------- Editing (the sliders, and the hex field in Indexed mode) ----------
// An edit changes the primary colour in steps: beginColorEdit, then setEditedColor any number of times,
// then finishColorEdit or cancelColorEdit.
// Indexed: the primary slot itself changes, so every pixel using it changes too.
// FreeColor: the image must not change, so the edit happens in a slot no pixel uses (the working slot).

// The edited slot's colour before the edit started. null when no edit is in progress.
let colorBeforeEdit: string | null = null;

// FreeColor: the primary's slot before the edit moved it onto a working slot.
// -1 when the primary didn't move (Indexed mode, or a primary colour no pixel uses yet).
let slotBeforeEdit = -1;

export function isColorEditInProgress(): boolean
{
  return colorBeforeEdit !== null;
}

// Returns false when the edit can't start (FreeColor with every slot in use)
export function beginColorEdit(): boolean
{
  const index = primaryColorIndex.value;

  if (project.value.colorMode === 'free')
  {
    const counts = countSlotUsage(project.value);

    // Pixels use this colour, or the secondary shares the slot: edit a copy in a working slot instead
    if (counts[index] > 0 || index === secondaryColorIndex.value)
    {
      const workingSlot = findUnusedSlot(project.value, index, secondaryColorIndex.value);

      if (workingSlot === -1)
      {
        showPaletteFullMessage();
        return false;
      }

      // Remember the working slot's own colour for undo and cancel, then make it a copy
      // of the primary colour, so the sliders continue from where they are
      colorBeforeEdit = project.value.palette[workingSlot];
      project.value.palette[workingSlot] = project.value.palette[index];
      slotBeforeEdit = index;
      primaryColorIndex.value = workingSlot;
      return true;
    }
  }

  colorBeforeEdit = project.value.palette[index];
  return true;
}

// Puts a new colour into the slot being edited (after beginColorEdit, that's always the primary slot)
export function setEditedColor(color: string): void
{
  project.value.palette[primaryColorIndex.value] = color;
  triggerRef(project);
}

// Keeps the edited colour and records it for undo
export function finishColorEdit(): void
{
  if (colorBeforeEdit === null)
  {
    return;
  }

  const index = primaryColorIndex.value;
  const colorAfter = project.value.palette[index];

  // Ending on the colour it started with changes nothing, so there's nothing to record
  if (colorAfter !== colorBeforeEdit)
  {
    if (project.value.colorMode === 'free')
    {
      // Is the final colour already in another slot? -1 means no.
      const existingSlot = findSlotWithColor(project.value, colorAfter, index);

      if (existingSlot !== -1)
      {
        // Reuse that slot, and give the working slot its old colour back.
        // Nothing changed in the end, so there's no history entry.
        project.value.palette[index] = colorBeforeEdit;
        triggerRef(project);
        primaryColorIndex.value = existingSlot;
      }
      else
      {
        // A new colour: the working slot keeps it. Undo returns the primary to the slot it started on.
        let selectedSlotBefore = index;

        if (slotBeforeEdit !== -1)
        {
          selectedSlotBefore = slotBeforeEdit;
        }

        recordSlotTake(index, colorBeforeEdit, colorAfter, 'primary', selectedSlotBefore);
      }
    }
    else
    {
      recordPaletteChange(index, colorBeforeEdit, colorAfter);
    }
  }

  colorBeforeEdit = null;
  slotBeforeEdit = -1;
}

// Puts everything back as it was before beginColorEdit
export function cancelColorEdit(): void
{
  if (colorBeforeEdit === null)
  {
    return;
  }

  // The slot that was edited gets its old colour back
  project.value.palette[primaryColorIndex.value] = colorBeforeEdit;

  // FreeColor: if the edit moved the primary onto a working slot, move it back
  if (slotBeforeEdit !== -1)
  {
    primaryColorIndex.value = slotBeforeEdit;
  }

  colorBeforeEdit = null;
  slotBeforeEdit = -1;
  triggerRef(project);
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