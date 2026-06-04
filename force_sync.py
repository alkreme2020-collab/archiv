import os
from huggingface_hub import HfApi

token = os.getenv("HF_TOKEN")
if not token:
    raise ValueError("HF_TOKEN environment variable is not set")
repo_id = "mohsin2026/space1"
api = HfApi()

print(f"Uploading entire folder to {repo_id}...")

api.upload_folder(
    folder_path=".",
    repo_id=repo_id,
    repo_type="space",
    token=token,
    commit_message="Force sync all files from local"
)

print("Full directory sync complete!")
