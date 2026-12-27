
use std::fs;
use std::io;
use std::path::Path;

pub enum WriteResult {
    Created,
    UpToDate,
    UpdateRequired,
    Updated,
}

pub fn write_init(
    directory: &Path,
    content: &str,
    update_existing: bool,
) -> io::Result<WriteResult> {
    let init_path = directory.join("__init__.py");

    if init_path.exists() {
        let existing_content = fs::read_to_string(&init_path)?;

        if existing_content == content {
            return Ok(WriteResult::UpToDate);
        }

        if !update_existing {
            return Ok(WriteResult::UpdateRequired);
        }

        fs::write(&init_path, content)?;

        return Ok(WriteResult::Updated);
    }

    fs::write(&init_path, content)?;

    Ok(WriteResult::Created)
}
