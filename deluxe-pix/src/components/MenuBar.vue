<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { saveCurrentProject } from '../saveCurrentProject';
import { requestNewProjectDialog, requestOpenProjectDialog } from '../editorState';


const listIsOpen = ref(false);

function toggleList():void
{
    listIsOpen.value = !listIsOpen.value;
}

function handleNew():void
{
    requestNewProjectDialog();
    listIsOpen.value = false;
}

function handleOpen():void
{
    requestOpenProjectDialog();
    listIsOpen.value = false;
}

function handleSave():void
{
    saveCurrentProject();
    listIsOpen.value = false;
}

function handleDummyEvent():void
{
    listIsOpen.value = false;
}

// Vue fills this with the menu bar's <div> once it's on the page (ref="menubar" in the template)
const menubar = ref<HTMLDivElement | null>(null);

// Runs on every pointer press anywhere in the window.
// Closes the list if the press was outside the menu bar.
function handlePointerDownAnywhere(event: PointerEvent): void
{
  if (listIsOpen.value === false)
  {
    return;
  }

  if (menubar.value === null)
  {
    return;
  }

  // event.target is whatever was pressed. TypeScript only knows it as an EventTarget,
  // which could also be something that isn't on the page (like window itself),
  // so check that it's a Node (a part of the page) before asking contains() about it.
  if (event.target instanceof Node && menubar.value.contains(event.target))
  {
    return;
  }

  listIsOpen.value = false;

  // This press was only meant to close the menu, so stop it here.
  // Nothing further down (the canvas, the palette, …) gets it, so no stray dot gets drawn.
  // This is a capture/bubble pass thing. eventlisteners listen during the bubble pass normally, 
  // which is too late for this scenario. So we pass true as an argument to addEventListener to 
  // tell it to listen during the capture pass instead. That way we can catch it here before it 
  // ever reaches the canvas.
  event.stopPropagation();
}

function handleKeyDownAnywhere(event: KeyboardEvent): void
{
    if (event.key === 'Escape')
    {
        listIsOpen.value = false;
    }
}

function startListening():void
{
  window.addEventListener('pointerdown', handlePointerDownAnywhere, true);
  window.addEventListener('keydown', handleKeyDownAnywhere);
}

function stopListening():void
{
  window.removeEventListener('pointerdown', handlePointerDownAnywhere, true);
  window.removeEventListener('keydown', handleKeyDownAnywhere);
}

onMounted(startListening);
onUnmounted(stopListening);

</script>


<template>
    <div class="menubar" ref="menubar">
        <button @click="toggleList">
            File
        </button>
        <ul v-if="listIsOpen" class="menu-list">
            <li><button @click="handleNew">New</button></li>
            <li><button @click="handleOpen">Open</button></li>
            <li><button @click="handleDummyEvent">Open recent ▸</button></li>
            <li><button @click="handleSave">Save</button></li>
            <li><button @click="handleDummyEvent">Save as</button></li>
            <li><button @click="handleDummyEvent">Export</button></li>
        </ul>
    </div>
</template>


<style scoped>
.menubar
{
  position: relative;   /* the dropdown below is placed relative to the menu bar */
  z-index: 10;          /* keeps the menu bar and its dropdown above the canvas and panels */
  text-align: left;     /* undoes the text-align: center inherited from #app in style.css */
}

.menu-list
{
  position: absolute;   /* taken out of the normal flow, so it no longer pushes anything down */
  top: 100%;            /* starts right at the bottom edge of the menu bar */
  left: 0;
  margin: 0;
  padding: 0;
  list-style: none;     /* no bullet points */
  background: #333344;
  border: 1px solid #999;
}

.menubar > button,
.menu-list button
{
  background: #333344;
  color: white;
  padding: 4px 12px;
  font-size: 14px;
  border: none;
  border-radius: 0;      /* square, like the rest of the UI */
  cursor: pointer;
}

/* Lighter when the pointer is over it, or when it's selected with Tab */
.menubar > button:hover,
.menubar > button:focus,
.menu-list button:hover,
.menu-list button:focus
{
  background: #444455;
}

.menu-list button
{
  display: block;        /* one command per line */
  width: 100%;           /* every command as wide as the widest one */
  min-width: 120px;      /* so short lists don't look cramped */
  text-align: left;
}
</style>