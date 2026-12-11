import io
import os
import tarfile

VERSION = "1.3.6"
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINUX_HOST_DIR = os.path.join(BASE_DIR, "linux-host")
OUTPUT_DIR = os.path.join(BASE_DIR, "Output")
PACKAGE_NAME = f"Setup_YT_Downloader-Linux-v{VERSION}"
TAR_PATH = os.path.join(OUTPUT_DIR, f"{PACKAGE_NAME}.tar.gz")

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"Creating Linux release archive: {TAR_PATH}")

    files = [
        ("ytdl_host.py", "ytdl_host.py", 0o644),
        ("install_linux.sh", "install.sh", 0o755),
        ("yt-downloader.service", "systemd/yt-downloader.service", 0o644),
        ("build_linux.sh", "build_linux.sh", 0o755),
    ]
    with tarfile.open(TAR_PATH, "w:gz") as tar:
        for source, destination, mode in files:
            with open(os.path.join(LINUX_HOST_DIR, source), "rb") as file:
                content = file.read().replace(b"\r\n", b"\n")
            entry = tarfile.TarInfo(f"{PACKAGE_NAME}/{destination}")
            entry.mode = mode
            entry.size = len(content)
            tar.addfile(entry, io.BytesIO(content))

    print(f"Successfully created: {TAR_PATH} ({os.path.getsize(TAR_PATH)} bytes)")

if __name__ == "__main__":
    main()
