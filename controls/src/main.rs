//! Runs the app for a host at the other end of standard input, such as the
//! WireOS launcher.

fn main() {
    if let Err(error) = viewwire_sdk::serve::serve_on_stdin(controls::Controls::new()) {
        eprintln!("controls: {error}");
        std::process::exit(1);
    }
}
