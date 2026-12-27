# PyInit

**PyInit** is a Visual Studio Code extension that automatically generates `__init__.py` files for Python packages.

It analyzes Python modules and generates the necessary imports and `__all__` declarations for their public classes.

## Features

- Automatically generates `__init__.py` files.
- Detects public classes declared at the top level of Python modules.
- Ignores private classes (names starting with `_`).
- Generates alphabetically sorted imports.
- Generates an alphabetically sorted `__all__` list.
- Excludes the existing `__init__.py` file from scanning.
- Detects when an existing `__init__.py` needs updating.
- Provides a visual Diff comparison before updating an existing file.
- Allows you to accept or cancel the proposed update.

## Installation

1. Download the latest `.vsix` package from the project's releases.
2. Open Visual Studio Code.
3. Open the Extensions panel (`Ctrl + Shift + X`).
4. Select the three-dot menu (`...`).
5. Choose **Install from VSIX...**.
6. Select the downloaded `.vsix` file.

## Usage

1. Open your Python project in Visual Studio Code.
2. Right-click the folder you want to process in the Explorer.
3. Select **PyInit: Generate __init__.py**.
4. PyInit analyzes the Python files directly inside the selected folder.
5. If an `__init__.py` file already exists and needs updating, PyInit opens a visual comparison.

You can then accept or cancel the proposed changes.

## Example

Suppose your package contains:

```text
users/
├── __init__.py
├── user.py
├── admin.py
└── guest.py
```

And the modules contain these public classes:

```python
# user.py
class User:
    pass
```

```python
# admin.py
class Admin:
    pass
```

```python
# guest.py
class Guest:
    pass
```

PyInit generates:

```python
from .admin import Admin
from .guest import Guest
from .user import User

__all__ = [
    "Admin",
    "Guest",
    "User",
]
```

## Current limitations

- Only scans `.py` files directly inside the selected folder.
- Does not scan subdirectories recursively.
- Currently exports public classes only.
- Functions and variables are not yet supported.

## Development

### Requirements

- Visual Studio Code
- Node.js and npm
- Rust and Cargo

### Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/PyInit.git
cd PyInit
```

### Build the Rust engine

```bash
cd engine
cargo build --release
```

### Prepare the extension

Copy the compiled engine into the extension's `bin` directory:

```bash
mkdir -p ../extension/bin
cp target/release/pyinit-engine.exe ../extension/bin/
```

### Compile TypeScript

```bash
cd ../extension
npm install
npm run compile
```

### Package the extension

```bash
npx vsce package
```

This generates a `.vsix` file that can be installed in Visual Studio Code.

## License

[Choose a license](https://choosealicense.com/) before distributing the project.