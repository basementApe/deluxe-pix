import { currentLayerIndex, project } from "./editorState";
import { currentFrameIndex } from "./editorState";
import { createLayer } from "./newProject";
import { insertLayer, removeLayer } from "./layerList";
import { recordLayerAdd, recordLayerDelete, recordLayerRename } from "./history";
import type { Layer } from "./model";
import { triggerRef } from "vue";

export function addLayer(name: string):void
{
    let frame = project.value.frames[currentFrameIndex.value];
    let newLayer = createLayer(name, project.value.width, project.value.height);

    const newPosition = currentLayerIndex.value + 1;

    insertLayer(frame, newLayer, newPosition);
    recordLayerAdd(frame, newLayer, newPosition);
}

// True if at least one pixel on the layer isn't transparent
function hasPaint(layer: Layer): boolean
{
  for (const slot of layer.pixels)
  {
    if (slot !== project.value.transparentIndex)
    {
      return true;    // one is enough, so no need to look at the rest
    }
  }

  return false;
}

export function deleteLayer():void
{
    const frame = project.value.frames[currentFrameIndex.value];
    const layer = frame.layers[currentLayerIndex.value];
    if (frame.layers.length === 1)
        return;
    const position = currentLayerIndex.value;
    if (hasPaint(layer))
    {
        const confirmed = window.confirm("Layer isn't empty. Still delete?");
        if (confirmed === false)
            return;
    }
    removeLayer(frame, position);
    recordLayerDelete(frame, layer, position);
}

export function renameLayer(newName: string):void
{
    const frame = project.value.frames[currentFrameIndex.value];
    const layer = frame.layers[currentLayerIndex.value];

    if (newName === "" || newName === layer.name)
      return;

    let oldName = layer.name;
    layer.name = newName;
    recordLayerRename(layer, oldName, newName);
    triggerRef(project);
}
