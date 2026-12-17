"use client";
import { Box, Image, Text, VStack } from "@chakra-ui/react";
import { useEffect, useRef } from "react";
import type { Comunicado } from "./types";

/**
 * Vídeo do comunicado. Com autoPlay, tenta tocar com som; se o navegador
 * bloquear (regra de autoplay), toca sem som e a pessoa liga o áudio nos controles.
 */
function VideoComunicado({
  url,
  mime,
  autoPlay,
}: {
  url: string;
  mime: string | null;
  autoPlay: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!autoPlay || !video) return;
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  }, [autoPlay, url]);

  return (
    <Box
      as="video"
      ref={ref}
      controls
      playsInline
      preload={autoPlay ? "auto" : "metadata"}
      maxH="60vh"
      w="full"
      borderRadius="md"
      bg="black"
    >
      <source src={url} type={mime ?? undefined} />
      Seu navegador não conseguiu reproduzir este vídeo.
    </Box>
  );
}

/** Mídia (imagem ou vídeo) e descrição de um comunicado. */
export default function ComunicadoConteudo({
  comunicado,
  autoPlay = false,
}: {
  comunicado: Pick<Comunicado, "midiaTipo" | "url" | "mime" | "descricao">;
  /** Inicia o vídeo sozinho (usado no popup para o usuário). */
  autoPlay?: boolean;
}) {
  const { midiaTipo, url, mime, descricao } = comunicado;
  return (
    <VStack align="stretch" spacing={4}>
      {url && midiaTipo === "IMAGEM" && (
        <Image
          src={url}
          alt="Comunicado"
          maxH="60vh"
          w="full"
          objectFit="contain"
          borderRadius="md"
          bg="blackAlpha.100"
        />
      )}
      {url && midiaTipo === "VIDEO" && (
        <VideoComunicado
          key={url}
          url={url}
          mime={mime ?? null}
          autoPlay={autoPlay}
        />
      )}
      {descricao && (
        <Text whiteSpace="pre-wrap" fontSize="md">
          {descricao}
        </Text>
      )}
    </VStack>
  );
}
