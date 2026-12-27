use tree_sitter::Parser;

use crate::models::python_module::PythonModule;

pub fn parse_python(source: &str) -> Result<PythonModule, String> {
    let mut parser = Parser::new();

    let language = tree_sitter_python::LANGUAGE;

    parser
        .set_language(&language.into())
        .map_err(|error| error.to_string())?;

    let tree = parser
        .parse(source, None)
        .ok_or_else(|| "Could not parse Python source".to_string())?;

    let mut module = PythonModule {
        classes: Vec::new(),
    };

    let root = tree.root_node();
    let mut cursor = root.walk();

    for node in root.named_children(&mut cursor) {
        if node.kind() != "class_definition" {
            continue;
        }

        let mut child_cursor = node.walk();

        let name = node
            .named_children(&mut child_cursor)
            .find(|child| child.kind() == "identifier")
            .and_then(|child| child.utf8_text(source.as_bytes()).ok());

        if let Some(name) = name {
            if !name.starts_with('_') {
                module.classes.push(name.to_string());
            }
        }
    }

    module.classes.sort();
    module.classes.dedup();

    Ok(module)
}