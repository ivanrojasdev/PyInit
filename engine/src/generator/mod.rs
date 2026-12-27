use crate::models::python_module::PythonModule;

pub fn generate_init(modules: &[(String, PythonModule)]) -> String {
    let mut imports = Vec::new();
    let mut all_classes = Vec::new();

    for (module_name, module) in modules {
        if module.classes.is_empty() {
            continue;
        }

        let mut classes = module.classes.clone();
        classes.sort();
        classes.dedup();

        let class_names = classes.join(", ");

        imports.push(format!(
            "from .{module_name} import {class_names}"
        ));

        all_classes.extend(classes);
    }

    all_classes.sort();
    all_classes.dedup();

    let mut output = imports.join("\n");

    if !output.is_empty() {
        output.push_str("\n\n");
    }

    output.push_str("__all__ = [\n");

    for class in all_classes {
        output.push_str(&format!("    \"{class}\",\n"));
    }

    output.push(']');
    output.push('\n');

    output
}