// ChemFig Studio desktop shell. The whole app is the HTML page in dist/app;
// this file only adds a native "save file" so figures land where the teacher chooses.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use percent_encoding::percent_decode_str;
use tauri::ipc::{InvokeBody, Request};

/// Write bytes sent from the page to a path the user picked in a save dialog.
#[tauri::command]
fn save_file(request: Request<'_>) -> Result<(), String> {
    let raw = request
        .headers()
        .get("x-path")
        .ok_or("missing file path")?
        .to_str()
        .map_err(|e| e.to_string())?;
    let path = percent_decode_str(raw).decode_utf8().map_err(|e| e.to_string())?;
    match request.body() {
        InvokeBody::Raw(bytes) => std::fs::write(path.as_ref(), bytes).map_err(|e| e.to_string()),
        _ => Err("expected file contents".into()),
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .run(tauri::generate_context!())
        .expect("error while running ChemFig Studio");
}
