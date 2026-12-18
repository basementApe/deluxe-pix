<script setup lang="ts">
import { ref } from 'vue';
import { saveCurrentProject } from '../saveCurrentProject';
import { requestNewProjectDialog } from '../editorState';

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
    listIsOpen.value = false;
}

function handleSave():void
{
    saveCurrentProject();
    listIsOpen.value = false;
}

</script>


<template>
    <div class="menubar">
        <button @click="toggleList">
            File
        </button>
        <ul v-if="listIsOpen" class="menu-list">
            <li><button @click="handleNew">New</button></li>
            <li><button @click="handleOpen">Open</button></li>
            <li><button @click="handleOpen">Open recent</button></li>
            <li><button @click="handleSave">Save</button></li>
        </ul>
    </div>
</template>


<style scoped>
.menubar
{
  position: relative;   /* the dropdown below is placed relative to the menu bar */
  z-index: 10;          /* keeps the menu bar and its dropdown above the canvas and panels */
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