import { currentLayerIndex, project } from "./editorState";
import { currentFrameIndex } from "./editorState";
import { createLayer } from "./newProject";
import { insertLayer } from "./layerList";
import { recordLayerAdd } from "./history";

export function addLayer(name: string):void
{
    let frame = project.value.frames[currentFrameIndex.value];
    let newLayer = createLayer(name, project.value.width, project.value.height);

    const newPosition = currentLayerIndex.value + 1;

    insertLayer(frame, newLayer, newPosition);
    recordLayerAdd(frame, newLayer, newPosition);
}

