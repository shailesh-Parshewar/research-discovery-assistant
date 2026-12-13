import { Box, Container } from "@chakra-ui/react";
import { ReactNode } from "react";

const HomeLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      h={"full"}
      maxH={"full"}
      overflowY={"scroll"}
      overflowX={"hidden"}
      w={"full"}
      display={"flex"}
    >
      <Container as="aside" w={"md"} minH="full">
        navbar
      </Container>
      <Container flexGrow={1} minH={"full"}>
        {children}
      </Container>
    </Box>
  );
};

export default HomeLayout;
