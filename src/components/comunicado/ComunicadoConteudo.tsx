"use client";
import { Box, Image, Text, VStack } from "@chakra-ui/react";
import type { Comunicado } from "./types";

/** Mídia (imagem ou vídeo) e descrição de um comunicado. */
export default function ComunicadoConteudo({
  comunicado,
}: {
  comunicado: Pick<Comunicado, "midiaTipo" | "url" | "mime" | "descricao">;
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
        <Box
          as="video"
          controls
          playsInline
          preload="metadata"
          maxH="60vh"
          w="full"
          borderRadius="md"
          bg="black"
        >
          <source src={url} type={mime ?? undefined} />
          Seu navegador não conseguiu reproduzir este vídeo.
        </Box>
      )}
      {descricao && (
        <Text whiteSpace="pre-wrap" fontSize="md">
          {descricao}
        </Text>
      )}
    </VStack>
  );
}
