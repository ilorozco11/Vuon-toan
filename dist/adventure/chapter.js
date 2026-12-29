// Each scene links its story to the exact objects children can manipulate.
export function scene(title, interaction, asset, noun, story) {
  return {title, interaction, asset, noun, story};
}

export function chapter(title, scenes, outcome) {
  return {title, scenes, outcome};
}

