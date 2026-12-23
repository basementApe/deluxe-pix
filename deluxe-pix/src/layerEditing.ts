import { triggerRef } from "vue";
import { currentLayerIndex, project } from "./editorState";
import { currentFrameIndex } from "./editorState";
import { createLayer } from "./newProject";

export function addLayer(name: string):void
{
    let layers = project.value.frames[currentFrameIndex.value].layers;
    let newLayer = createLayer(name, project.value.width, project.value.height);

    const newPosition = currentLayerIndex.value + 1;

    layers.splice(newPosition, 0, newLayer);
    currentLayerIndex.value = newPosition;
    triggerRef(project);
}

