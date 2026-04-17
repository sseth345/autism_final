# Autism-Custom LLM Training (LoRA)

This folder gives you a real fine-tuning pipeline (not prompt-only) so you can show your teacher that a custom model was trained on an autism-related dataset.

## What this training stack does

1. Downloads an autism-related dataset (`mridul3301/autism-screening-data` by default).
2. Converts it into instruction-tuning format (`messages` JSONL).
3. Fine-tunes a base instruction model with LoRA adapters.
4. Runs local inference with the trained adapter.

## Files

- `prepare_autism_dataset.py`: Dataset ingestion + JSONL conversion.
- `finetune_autism_lora.py`: LoRA fine-tuning script.
- `infer_autism_model.py`: Test inference script with trained adapter.
- `requirements.txt`: Training dependencies.

## Recommended environment

- Google Colab (T4/A100) or local NVIDIA GPU.
- Python 3.10+.
- 16 GB+ GPU VRAM recommended for 3B models with 4-bit quantization.

## 1) Install dependencies

```bash
pip install -r training/requirements.txt
```

## 2) Prepare autism dataset

```bash
python training/prepare_autism_dataset.py \
  --dataset_id mridul3301/autism-screening-data \
  --split train \
  --output training/data/autism_instruction.jsonl
```

Optional quick run:

```bash
python training/prepare_autism_dataset.py --max_rows 1000
```

## 3) Fine-tune with LoRA

```bash
python training/finetune_autism_lora.py \
  --train_file training/data/autism_instruction.jsonl \
  --base_model Qwen/Qwen2.5-3B-Instruct \
  --output_dir training/checkpoints/autism-lora \
  --use_4bit \
  --epochs 1 \
  --batch_size 2 \
  --grad_accum 8
```

If you want Llama instead, replace `--base_model` with an allowed Llama Instruct checkpoint.

## 4) Test the trained adapter

```bash
python training/infer_autism_model.py \
  --base_model Qwen/Qwen2.5-3B-Instruct \
  --adapter_dir training/checkpoints/autism-lora \
  --prompt "I feel overwhelmed in noisy places. Help me calm down."
```

## How to prove training to your teacher

Capture and show:

1. Dataset preparation logs (`Rows written: ...`).
2. Training logs (loss decreasing across steps/epochs).
3. Saved adapter folder (`training/checkpoints/autism-lora`).
4. Before/after inference comparison:
   - Base model response
   - Fine-tuned model response
5. Optional evaluation sample outputs and rubric (clarity, tone, emotional support).

## Notes on ethics and data quality

- Autism-related data can include sensitive language. Review samples before training.
- De-identify any custom/private data.
- Use the model as assistive support only, not a diagnostic tool.
- Add guardrails before any real deployment.

