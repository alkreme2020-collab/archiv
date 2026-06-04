import os
from huggingface_hub import HfApi

token = os.getenv("HF_TOKEN")
if not token:
    raise ValueError("HF_TOKEN environment variable is not set")
repo_id = "mohsin2026/space1"
api = HfApi()

# قائمة الملفات المحدثة
files_to_upload = [
    ("Dockerfile", "Dockerfile"),
    ("app.py", "app.py"),
    ("requirements.txt", "requirements.txt"),
    ("frontend/package.json", "frontend/package.json"),
    ("frontend/tailwind.config.js", "frontend/tailwind.config.js"),
    ("frontend/src/index.css", "frontend/src/index.css"),
    ("frontend/src/App.tsx", "frontend/src/App.tsx"),
    ("frontend/src/store.ts", "frontend/src/store.ts"),
    ("frontend/src/components/Header.tsx", "frontend/src/components/Header.tsx"),
    ("frontend/src/components/Player.tsx", "frontend/src/components/Player.tsx"),
    ("frontend/src/pages/Home.tsx", "frontend/src/pages/Home.tsx"),
    ("frontend/src/pages/Upload.tsx", "frontend/src/pages/Upload.tsx"),
    ("frontend/src/pages/Admin.tsx", "frontend/src/pages/Admin.tsx"),
    ("frontend/src/utils/downloadAudio.ts", "frontend/src/utils/downloadAudio.ts"),
]

print(f"Uploading files to {repo_id}...")

for local_path, repo_path in files_to_upload:
    if os.path.exists(local_path):
        print(f"Uploading {local_path} to {repo_path}...")
        api.upload_file(
            path_or_fileobj=local_path,
            path_in_repo=repo_path,
            repo_id=repo_id,
            repo_type="space",
            token=token,
            commit_message=f"Update {repo_path}"
        )
    else:
        print(f"File {local_path} not found, skipping.")

print("Deployment complete!")
