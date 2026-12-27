
mod generator;
mod models;
mod parser;
mod scanner;
mod writer;

use std::{env, fs, path::Path};

fn main() {
    let args: Vec<String> = env::args().collect();

    if args.len() < 2 {
        eprintln!("Usage: pyinit-engine <directory>");
        std::process::exit(1);
    }

    let directory = Path::new(&args[1]);

    let files = match scanner::scan_directory(directory) {
        Ok(files) => files,
        Err(error) => {
            eprintln!("Error scanning directory: {error}");
            std::process::exit(1);
        }
    };

    let mut modules = Vec::new();

    for file in files {
        let file_path = directory.join(&file);

        let source = match fs::read_to_string(&file_path) {
            Ok(source) => source,
            Err(error) => {
                eprintln!("Error reading {file}: {error}");
                std::process::exit(1);
            }
        };

        let module_name = file_path
            .file_stem()
            .unwrap()
            .to_string_lossy()
            .into_owned();

        match parser::parse_python(&source) {
            Ok(module) => {
                modules.push((module_name, module));
            }
            Err(error) => {
                eprintln!("Error parsing {file}: {error}");
                std::process::exit(1);
            }
        }
    }

    let has_classes = modules
        .iter()
        .any(|(_, module)| !module.classes.is_empty());

    if !has_classes {
        println!("NO_PUBLIC_CLASSES");
        return;
    }

    let content = generator::generate_init(&modules);

    // Devuelve el contenido generado sin modificar __init__.py.
    if args.iter().any(|arg| arg == "--preview") {
        print!("{content}");
        return;
    }

    let update_existing = args.iter().any(|arg| arg == "--update");

    match writer::write_init(directory, &content, update_existing) {
        Ok(writer::WriteResult::Created) => {
            println!("CREATED");
        }
        Ok(writer::WriteResult::UpToDate) => {
            println!("UP_TO_DATE");
        }
        Ok(writer::WriteResult::UpdateRequired) => {
            println!("UPDATE_REQUIRED");
        }
        Ok(writer::WriteResult::Updated) => {
            println!("UPDATED");
        }
        Err(error) => {
            eprintln!("Error writing __init__.py: {error}");
            std::process::exit(1);
        }
    }
}
