import os
from huggingface_hub import HfApi

token = os.getenv("HF_TOKEN")
if not token:
    raise ValueError("HF_TOKEN environment variable is not set")
repo_id = "mohsin2026/space1"
api = HfApi()

files_to_sync = ["frontend/src/components/Player.tsx"]

print("Uploading critical files...")
for file_path in files_to_sync:
    if os.path.exists(file_path):
        api.upload_file(
            path_or_fileobj=file_path,
            path_in_repo=file_path,
            repo_id=repo_id,
            repo_type="space",
            token=token,
            commit_message="Force update Player.tsx"
        )
        print(f"Uploaded {file_path}")
    else:
        print(f"File {file_path} not found.")
print("Sync complete.")
