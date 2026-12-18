---
title: 潮声译 ChaoShengYi Edge（CSY）｜潮汕话 ⇄ 普通话，完全离线的端侧语音翻译
published: 2026-12-18T00:46:14.908Z
draft: false
description: 潮汕话有自己的字、自己的音，却长期缺少好用的数字工具。潮声译（ChaoShengYi，简称 CSY）把「听得懂、译得对、说得出」装进一台普通设备：潮汕话语音先转写成潮汕话正字，再翻译成普通话；反过来，普通话也能转成自然的潮汕话并朗读出来。
lang: zh_CN
---


潮汕话有自己的字、自己的音，却长期缺少好用的数字工具。**潮声译（ChaoShengYi，简称 CSY）** 把「听得懂、译得对、说得出」装进一台普通设备：潮汕话语音先转写成潮汕话正字，再翻译成普通话；反过来，普通话也能转成自然的潮汕话并朗读出来。

我已经部署了一个DEMO（仅集成了前端推理功能，不涉及数据传输。所有处理均在端侧本地运行，不储存任何用户数据）请访问 https://csy.azeta.top 使用~

整个模型包不到 500MB，ASR、双向翻译和语音合成全部在本地运行，不依赖服务器、不需要联网、甚至不需要一张好的显卡，端侧处理器即可以进行推理。

- 潮汕话识别（ASR）：Whisper-small 端侧压缩版，400 句未见说话人评测 CER 13.61%，留出说话人集 15.58%
- 双向翻译（MT）：潮汕话 ⇄ 普通话，16 层蒸馏学生模型，40 句集 chrF 41.59 / 94.95
- 潮汕话合成（TTS）：Matcha + HiFi-GAN 端侧版，30 句回识评测 char CER 21.04%、p-sim 0.8807，支持 6 套地区口音映射
- 原创虚拟音色 vsyn_teo_c1：不克隆、不模仿任何真人声音
- 完全离线：无付费 API、无云端上传、端侧 ONNX Runtime 推理

模型已公开在 Hugging Face：[GingerH/CSY-Teochew-ASR-Edge](https://huggingface.co/GingerH/CSY-Teochew-ASR-Edge)、[GingerH/CSY-Teochew-MT-Edge](https://huggingface.co/GingerH/CSY-Teochew-MT-Edge)、[GingerH/CSY-Teochew-TTS-Edge](https://huggingface.co/GingerH/CSY-Teochew-TTS-Edge)，许可为 CC BY-NC 4.0（非商业使用；
商业使用需另行取得书面许可）。这是一个仍在迭代的研究原型，欢迎研究者与潮汕话母语者试用、反馈，一起把潮汕话的语音技术做得更好。
