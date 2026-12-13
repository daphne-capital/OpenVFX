use std::{env, fs, path::PathBuf};

fn main() {
    let root =
        PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("../../catalog/domains");
    println!("cargo:rerun-if-changed={}", root.display());
    let mut paths: Vec<_> = fs::read_dir(root)
        .unwrap()
        .map(|item| item.unwrap().file_name().into_string().unwrap())
        .filter(|file| file.ends_with(".json"))
        .collect();
    paths.sort();
    let mut rows = String::from("&[\n");
    for file in paths {
        let slug = file.strip_suffix(".json").unwrap();
        assert!(
            slug.bytes()
                .all(|b| b.is_ascii_lowercase() || b == b'-' || b.is_ascii_digit())
        );
        rows.push_str(&format!(r#"("{slug}",include_str!(concat!(env!("CARGO_MANIFEST_DIR"),"/../../catalog/domains/{file}"))),"#));
    }
    rows.push(']');
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("domains.rs"),
        rows,
    )
    .unwrap();
}
