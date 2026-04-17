import argparse
import json
import os
import re
from typing import Dict, Iterable, Optional, Tuple

from datasets import load_dataset


SYSTEM_PROMPT = (
    "You are an autism-support assistant. Use clear, literal language, avoid sarcasm, "
    "and include emotion tags like [calm], [supportive], [happy] where appropriate."
)


def clean_text(value: Optional[str]) -> str:
    if value is None:
        return ""
    text = str(value)
    text = text.replace("\u200b", " ").replace("\r", " ").replace("\n", " ").strip()
    text = re.sub(r"\s+", " ", text)
    return text


def infer_pair_keys(example: Dict) -> Optional[Tuple[str, str]]:
    candidate_pairs = [
        ("information", "result"),
        ("user_input", "assistant_output"),
        ("user_input", "response"),
        ("prompt", "response"),
        ("instruction", "output"),
        ("question", "answer"),
        ("input", "output"),
        ("utterance", "response"),
    ]

    keys = set(example.keys())
    for user_key, assistant_key in candidate_pairs:
        if user_key in keys and assistant_key in keys:
            return user_key, assistant_key
    return None


def rows_to_instruction_data(rows: Iterable[Dict], user_key: str, assistant_key: str):
    for row in rows:
        user = clean_text(row.get(user_key))
        assistant = clean_text(row.get(assistant_key))
        if len(user) < 8 or len(assistant) < 8:
            continue

        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user},
            {"role": "assistant", "content": assistant},
        ]
        yield {"messages": messages}


def main():
    parser = argparse.ArgumentParser(description="Prepare autism-related dataset for instruction fine-tuning.")
    parser.add_argument("--dataset_id", default="mridul3301/autism-screening-data")
    parser.add_argument("--split", default="train")
    parser.add_argument("--output", default="training/data/autism_instruction.jsonl")
    parser.add_argument("--max_rows", type=int, default=0, help="0 means use all rows")
    args = parser.parse_args()

    dataset = load_dataset(args.dataset_id, split=args.split)
    sample = dataset[0]
    pair_keys = infer_pair_keys(sample)
    if not pair_keys:
        raise RuntimeError(
            "Could not infer user/assistant columns. Update infer_pair_keys() for this dataset."
        )
    user_key, assistant_key = pair_keys

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    written = 0
    with open(args.output, "w", encoding="utf-8") as f:
        for item in rows_to_instruction_data(dataset, user_key, assistant_key):
            f.write(json.dumps(item, ensure_ascii=False) + "\n")
            written += 1
            if args.max_rows > 0 and written >= args.max_rows:
                break

    print(f"Dataset: {args.dataset_id}")
    print(f"Columns used: user='{user_key}', assistant='{assistant_key}'")
    print(f"Rows written: {written}")
    print(f"Output file: {args.output}")


if __name__ == "__main__":
    main()
