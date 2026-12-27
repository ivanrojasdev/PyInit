use std::fs;
use std::path::Path;

pub fn scan_directory(directory: &Path) -> std::io::Result<Vec<String>> {
    let mut files = Vec::new();

    for entry in fs::read_dir(directory)? {
        let entry = entry?;
        let path = entry.path();

        if !path.is_file() {
            continue;
        }

        if path.extension().is_some_and(|extension| extension == "py") {
            let file_name = path.file_name().unwrap().to_string_lossy();

            if file_name != "__init__.py" {
                files.push(file_name.into_owned());
            }
        }
    }

    files.sort();

    Ok(files)
}