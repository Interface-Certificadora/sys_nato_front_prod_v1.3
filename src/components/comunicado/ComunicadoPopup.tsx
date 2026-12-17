"use client";
import {
  Button,
  Checkbox,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import ComunicadoConteudo from "./ComunicadoConteudo";
import type { Comunicado } from "./types";

// Fechados sem marcar como lido: voltam só no próximo acesso
const CHAVE_SESSAO = "comunicados-dispensados";

const dispensados = (): number[] => {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO) ?? "[]");
  } catch {
    return [];
  }
};

/**
 * Mostra, ao entrar no sistema, os comunicados do admin que o usuário
 * ainda não marcou como lidos (um de cada vez).
 */
export default function ComunicadoPopup() {
  const [fila, setFila] = useState<Comunicado[]>([]);
  const [naoMostrar, setNaoMostrar] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch("/api/comunicado/pendentes", {
          cache: "no-store",
        });
        if (!resp.ok) return;
        const lista: Comunicado[] = await resp.json();
        const fechados = dispensados();
        setFila(lista.filter((c) => !fechados.includes(c.id)));
      } catch {
        // Comunicado não pode atrapalhar o uso do sistema
      }
    })();
  }, []);

  const atual = fila[0];
  const total = fila.length;

  const fechar = async () => {
    if (!atual) return;
    setSalvando(true);
    try {
      if (naoMostrar) {
        await fetch(`/api/comunicado/${atual.id}/lido`, { method: "POST" });
      } else {
        sessionStorage.setItem(
          CHAVE_SESSAO,
          JSON.stringify([...dispensados(), atual.id]),
        );
      }
    } catch {
      // se falhar, volta a aparecer no próximo acesso
    } finally {
      setSalvando(false);
      setNaoMostrar(false);
      setFila((f) => f.slice(1));
    }
  };

  if (!atual) return null;

  return (
    <Modal
      isOpen
      onClose={fechar}
      size="2xl"
      isCentered
      scrollBehavior="inside"
      closeOnOverlayClick={false}
    >
      <ModalOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
      <ModalContent mx={3}>
        <ModalHeader pr={12}>
          {atual.titulo || "Comunicado"}
          {total > 1 && (
            <Text fontSize="xs" fontWeight="normal" color="gray.500">
              1 de {total} comunicados
            </Text>
          )}
        </ModalHeader>
        <ModalCloseButton isDisabled={salvando} />
        <ModalBody>
          <ComunicadoConteudo comunicado={atual} autoPlay />
        </ModalBody>
        <ModalFooter>
          <Flex
            w="full"
            justify="space-between"
            align={{ base: "stretch", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap={3}
          >
            <Checkbox
              isChecked={naoMostrar}
              onChange={(e) => setNaoMostrar(e.target.checked)}
              colorScheme="green"
            >
              Li e não quero ver novamente
            </Checkbox>
            <Button
              colorScheme="green"
              bg="#00713D"
              _hover={{ bg: "#005a31" }}
              onClick={fechar}
              isLoading={salvando}
            >
              {total > 1 ? "Próximo" : "Fechar"}
            </Button>
          </Flex>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
