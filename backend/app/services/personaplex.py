import numpy as np
import io
import soundfile as sf
import torch
import sentencepiece
from typing import Optional, Tuple
import structlog
from huggingface_hub import hf_hub_download

from app.core.config import get_settings

logger = structlog.get_logger()
settings = get_settings()


class PersonaPlexService:
    def __init__(self):
        self.mimi = None
        self.other_mimi = None
        self.lm = None
        self.lm_gen = None
        self.text_tokenizer = None
        self.frame_size = None
        self._loaded = False
        self._mock_mode = False
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

    async def load_model(self):
        if self._loaded:
            return

        try:
            from moshi.models import loaders, LMGen
            from huggingface_hub import login

            login(token=settings.HUGGINGFACE_TOKEN)

            logger.info("Loading PersonaPlex model", model_id=settings.PERSONAPLEX_MODEL_ID, device=self.device)

            hf_repo = settings.PERSONAPLEX_MODEL_ID

            logger.info("Loading Mimi encoder/decoder")
            mimi_weight = hf_hub_download(hf_repo, loaders.MIMI_NAME, token=settings.HUGGINGFACE_TOKEN)
            self.mimi = loaders.get_mimi(mimi_weight, self.device)
            self.other_mimi = loaders.get_mimi(mimi_weight, self.device)

            logger.info("Loading text tokenizer")
            tokenizer_path = hf_hub_download(hf_repo, loaders.TEXT_TOKENIZER_NAME, token=settings.HUGGINGFACE_TOKEN)
            self.text_tokenizer = sentencepiece.SentencePieceProcessor(tokenizer_path)

            logger.info("Loading Moshi LM")
            moshi_weight = hf_hub_download(hf_repo, loaders.MOSHI_NAME, token=settings.HUGGINGFACE_TOKEN)
            self.lm = loaders.get_moshi_lm(moshi_weight, device=self.device)
            self.lm.eval()

            self.frame_size = int(self.mimi.sample_rate / self.mimi.frame_rate)

            self.lm_gen = LMGen(
                self.lm,
                audio_silence_frame_cnt=int(0.5 * self.mimi.frame_rate),
                sample_rate=self.mimi.sample_rate,
                device=self.device,
                frame_rate=self.mimi.frame_rate,
                use_sampling=True,
                temp=0.8,
                temp_text=0.8,
                top_k=50,
                top_k_text=50,
            )

            self.mimi.streaming_forever(1)
            self.other_mimi.streaming_forever(1)
            self.lm_gen.streaming_forever(1)

            logger.info("Warming up model")
            self._warmup()

            self._loaded = True
            self._mock_mode = False
            logger.info("PersonaPlex model loaded successfully", device=self.device)

        except Exception as e:
            logger.warning("Failed to load PersonaPlex model, running in mock mode", error=str(e))
            self._loaded = True
            self._mock_mode = True

    def _warmup(self):
        for _ in range(4):
            chunk = torch.zeros(1, 1, self.frame_size, dtype=torch.float32, device=self.device)
            codes = self.mimi.encode(chunk)
            _ = self.other_mimi.encode(chunk)
            for c in range(codes.shape[-1]):
                tokens = self.lm_gen.step(codes[:, :, c : c + 1])
                if tokens is None:
                    continue
                _ = self.mimi.decode(tokens[:, 1:9])
                _ = self.other_mimi.decode(tokens[:, 1:9])
        if torch.cuda.is_available():
            torch.cuda.synchronize()

    async def process_audio(
        self,
        audio_data: bytes,
        persona_prompt: str = "You are a helpful assistant.",
        voice_id: str = "EN-NAT-FEMALE-1",
    ) -> Tuple[bytes, str]:
        if not self._loaded:
            await self.load_model()

        if self._mock_mode:
            return self._mock_response(audio_data)

        try:
            from moshi.models.lm import load_audio as lm_load_audio
            from moshi.models.lm import _iterate_audio as lm_iterate_audio
            from moshi.models.lm import encode_from_sphn as lm_encode_from_sphn

            self.mimi.reset_streaming()
            self.other_mimi.reset_streaming()
            self.lm_gen.reset_streaming()

            if len(persona_prompt) > 0:
                cleaned = persona_prompt.strip()
                if not cleaned.startswith("<system>"):
                    cleaned = f"<system> {cleaned} <system>"
                self.lm_gen.text_prompt_tokens = self.text_tokenizer.encode(cleaned)
            else:
                self.lm_gen.text_prompt_tokens = None

            voice_prompt_path = self._get_voice_path(voice_id)
            if voice_prompt_path and voice_prompt_path.endswith('.pt'):
                self.lm_gen.load_voice_prompt_embeddings(voice_prompt_path)
            elif voice_prompt_path:
                self.lm_gen.load_voice_prompt(voice_prompt_path)

            self.lm_gen.step_system_prompts(self.mimi)
            self.mimi.reset_streaming()

            temp_dir = "D:/hf-cache/voices"
            import os
            os.makedirs(temp_dir, exist_ok=True)
            input_wav_path = os.path.join(temp_dir, "temp_input.wav")
            with open(input_wav_path, "wb") as f:
                f.write(audio_data)

            user_audio = lm_load_audio(input_wav_path, self.mimi.sample_rate)

            generated_frames = []
            generated_text_tokens = []

            for user_encoded in lm_encode_from_sphn(
                self.mimi,
                lm_iterate_audio(
                    user_audio, sample_interval_size=self.lm_gen._frame_size, pad=True
                ),
                max_batch=1,
            ):
                steps = user_encoded.shape[-1]
                for c in range(steps):
                    step_in = user_encoded[:, :, c : c + 1]
                    tokens = self.lm_gen.step(step_in)
                    if tokens is None:
                        continue
                    if tokens.shape[-1] > 1 and tokens[0, 0, 0] not in (0, 3):
                        generated_text_tokens.append(tokens[0, 0, 0].item())
                    pcm = self.mimi.decode(tokens[:, 1:9])
                    _ = self.other_mimi.decode(tokens[:, 1:9])
                    pcm = pcm.detach().cpu().numpy()[0, 0]
                    generated_frames.append(pcm)

            if generated_frames:
                response_audio = np.concatenate(generated_frames)
            else:
                response_audio = np.zeros(self.mimi.sample_rate, dtype=np.float32)

            audio_buffer = io.BytesIO()
            sf.write(audio_buffer, response_audio, self.mimi.sample_rate, format="WAV")
            audio_bytes = audio_buffer.getvalue()

            if generated_text_tokens:
                text_response = self.text_tokenizer.decode(generated_text_tokens)
            else:
                text_response = ""

            try:
                os.remove(input_wav_path)
            except:
                pass

            return audio_bytes, text_response

        except Exception as e:
            logger.error("Error processing audio", error=str(e))
            return self._mock_response(audio_data)

    def _get_voice_path(self, voice_id: str) -> Optional[str]:
        voice_map = {
            "EN-NAT-FEMALE-1": "NATF0.pt",
            "EN-NAT-FEMALE-2": "NATF1.pt",
            "EN-NAT-MALE-1": "NATM0.pt",
            "EN-NAT-MALE-2": "NATM1.pt",
            "EN-VAR-FEMALE-1": "VARF0.pt",
            "EN-VAR-MALE-1": "VARM0.pt",
        }
        filename = voice_map.get(voice_id)
        if filename:
            try:
                return hf_hub_download(settings.PERSONAPLEX_MODEL_ID, filename)
            except:
                pass
        return None

    def _mock_response(self, audio_data: bytes) -> Tuple[bytes, str]:
        sample_rate = 24000
        duration = 2.0
        t = np.linspace(0, duration, int(sample_rate * duration), False)
        response_audio = np.sin(2 * np.pi * 440 * t) * 0.3
        response_audio = (response_audio * 32767).astype(np.int16)

        audio_buffer = io.BytesIO()
        sf.write(audio_buffer, response_audio, sample_rate, format="WAV")
        audio_bytes = audio_buffer.getvalue()

        text_response = "I'm running in demo mode. The PersonaPlex model could not be loaded. Please deploy on a Linux server with GPU support for full functionality."
        return audio_bytes, text_response

    def get_available_voices(self) -> list[dict]:
        return [
            {"id": "EN-NAT-FEMALE-1", "name": "Natural Female", "category": "NAT", "gender": "female"},
            {"id": "EN-NAT-MALE-1", "name": "Natural Male", "category": "NAT", "gender": "male"},
            {"id": "EN-VAR-FEMALE-1", "name": "Varied Female", "category": "VAR", "gender": "female"},
            {"id": "EN-VAR-MALE-1", "name": "Varied Male", "category": "VAR", "gender": "male"},
            {"id": "EN-NAT-FEMALE-2", "name": "Natural Female 2", "category": "NAT", "gender": "female"},
            {"id": "EN-NAT-MALE-2", "name": "Natural Male 2", "category": "NAT", "gender": "male"},
        ]


personaplex_service = PersonaPlexService()
