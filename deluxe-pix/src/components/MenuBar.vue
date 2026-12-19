<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { saveCurrentProject } from '../saveCurrentProject';
import { requestNewProjectDialog, requestOpenProjectDialog, requestSaveAsDialog } from '../editorState';
import ProjectList from './ProjectList.vue';


const listIsOpen = ref(false);

function toggleList():void
{
    listIsOpen.value = !listIsOpen.value;
    if (listIsOpen.value === false)
    {
      closeMenus();
    }
}

// Whether the Open recent ▸ submenu is showing. Only ever true while the File list is open too.
const recentIsOpen = ref(false);

// The pointer moved onto "Open recent ▸" (or the submenu, which sits inside the same <li>)
function handleRecentPointerEnter(): void
{
  recentIsOpen.value = true;
}

// The pointer moved off the <li>, so off both "Open recent ▸" and its submenu
function handleRecentPointerLeave(event: PointerEvent): void
{
  // A finger fires pointerleave as soon as it lifts, which would close the submenu
  // right after a tap opened it. On touch, the menu closes the normal ways instead.
  if (event.pointerType === 'touch')
  {
    return;
  }

  recentIsOpen.value = false;
}

function handleNew():void
{
    requestNewProjectDialog();
    closeMenus();
}

function handleOpen():void
{
    requestOpenProjectDialog();
    closeMenus();
}

function handleSave():void
{
    saveCurrentProject();
    closeMenus();
}

function handleSaveAs():void
{
    requestSaveAsDialog();
    closeMenus();
}

function handleDummyEvent():void
{
    closeMenus();
}

// catch all for closing both File list and any submenus that might be open
function closeMenus():void
{
  listIsOpen.value = false;
  recentIsOpen.value = false;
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

  closeMenus();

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
        closeMenus();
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
            <li class="has-submenu" @pointerenter="handleRecentPointerEnter" @pointerleave="handleRecentPointerLeave">
                <button @click="handleRecentPointerEnter">Open recent ▸</button>
                <!-- Created fresh each time it opens (v-if), so the list is always current -->
                <div v-if="recentIsOpen" class="submenu">
                    <ProjectList :limit="5" @opened="closeMenus" />
                </div>
            </li>
            <li><button @click="handleSave">Save</button></li>
            <li><button @click="handleSaveAs">Save as</button></li>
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

/* The submenu is placed relative to its own line in the File list */
.has-submenu
{
  position: relative;
}

.submenu
{
  position: absolute;
  top: 0;               /* level with the "Open recent ▸" line */
  left: 100%;           /* starts at the right edge of the File list */
  min-width: 220px;
  background: #333344;
  border: 1px solid #999;
}

/* Everything below is inside ProjectList, so it needs :deep() to be reached */

.submenu :deep(ul)
{
  margin: 0;
  padding: 0;
  list-style: none;     /* no bullet points */
}

.submenu :deep(button)
{
  display: block;
  width: 100%;
  background: #333344;
  color: white;
  padding: 4px 12px;
  font-size: 14px;
  text-align: left;
  white-space: nowrap;  /* name and date stay on one line */
  border: none;
  border-radius: 0;
  cursor: pointer;
}

.submenu :deep(button:hover),
.submenu :deep(button:focus)
{
  background: #444455;
}

/* The date sits after the name, a little dimmer */
.submenu :deep(.project-date)
{
  margin-left: 12px;
  opacity: 0.6;
}

/* "No saved projects" */
.submenu :deep(p)
{
  margin: 0;
  padding: 4px 12px;
  color: white;
  font-size: 14px;
}
</style>